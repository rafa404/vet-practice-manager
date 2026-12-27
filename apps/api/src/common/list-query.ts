import { BadRequestException } from "@nestjs/common";
import { QueryFilter, Model } from "mongoose";

export interface ListQuery {
  search?: string;
  status?: string;
  page?: string | number;
  limit?: string | number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const toPositiveInt = (
  value: string | number | undefined,
  fallback: number,
  max: number,
): number => {
  const parsed = Number(value ?? fallback);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }
  return Math.min(Math.floor(parsed), max);
};

export const makeListFilter = <T = Record<string, unknown>>(
  query: ListQuery,
  searchFields: string[],
  baseFilter: QueryFilter<T> = {},
): QueryFilter<T> => {
  for (const value of [
    query.search,
    query.status,
    query.sortBy,
    query.sortOrder,
  ]) {
    if (
      value !== undefined &&
      (typeof value !== "string" || value.length > 120)
    ) {
      throw new BadRequestException("Invalid list query");
    }
  }
  const filter = { ...baseFilter, deletedAt: null } as QueryFilter<T>;

  if (query.status && query.status !== "all") {
    if (query.status === "active") {
      (filter as Record<string, unknown>).active = true;
    } else if (query.status === "inactive") {
      (filter as Record<string, unknown>).active = false;
    } else {
      (filter as Record<string, unknown>).status = query.status;
    }
  }

  if (query.search?.trim()) {
    const pattern = new RegExp(
      query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = searchFields.map((field) => ({
      [field]: pattern,
    }));
  }

  return filter;
};

export const listDocuments = async <T = Record<string, unknown>>(
  model: Model<T>,
  query: ListQuery,
  searchFields: string[],
  baseFilter: QueryFilter<T> = {},
  populate: string[] = [],
) => {
  const page = toPositiveInt(query.page, 1, 100000);
  const limit = toPositiveInt(query.limit, 25, 100);
  const allowedSortOrder = query.sortOrder === "asc" ? 1 : -1;
  const sortBy = query.sortBy?.trim() || "createdAt";

  if (
    !/^[a-zA-Z_][a-zA-Z0-9_]{0,49}$/.test(sortBy) ||
    !Object.hasOwn(model.schema.paths, sortBy)
  ) {
    throw new BadRequestException("Invalid sort field");
  }

  const filter = makeListFilter<T>(query, searchFields, baseFilter);
  const findQuery = model
    .find(filter)
    .sort({ [sortBy]: allowedSortOrder })
    .skip((page - 1) * limit)
    .limit(limit);

  for (const path of populate) findQuery.populate(path);

  const [data, total] = await Promise.all([
    findQuery.exec(),
    model.countDocuments(filter).exec(),
  ]);

  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};
