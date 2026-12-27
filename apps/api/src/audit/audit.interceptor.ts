import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { Observable, tap } from "rxjs";
import { AuditService } from "./audit.service";

interface AuditableRequest {
  method: string;
  path?: string;
  url?: string;
  params?: Record<string, string>;
  user?: {
    id?: string;
    email?: string;
    role?: string;
  };
}

interface MutationResponse {
  _id?: string | { toString(): string };
  id?: string;
  name?: string;
  email?: string;
  prescriptionNo?: string;
  status?: string;
}

const actionForMethod = (method: string): string | null => {
  if (method === "POST") return "Created";
  if (method === "PATCH") return "Updated";
  if (method === "DELETE") return "Deleted";
  return null;
};

const entityForPath = (path: string): string | null => {
  const [segment] = path.split("?")[0].split("/").filter(Boolean);
  if (!segment || segment === "auth" || segment === "audit") return null;
  return segment
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const responseId = (
  body: MutationResponse | undefined,
  fallback?: string,
): string | undefined => {
  if (!body) return fallback;
  if (body._id)
    return typeof body._id === "string" ? body._id : body._id.toString();
  return body.id ?? fallback;
};

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<AuditableRequest>();
    const action = actionForMethod(request.method);
    const path = request.path ?? request.url ?? "";
    const entity = entityForPath(path);

    if (!action || !entity) {
      return next.handle();
    }

    return next.handle().pipe(
      tap((body: MutationResponse) => {
        const entityId = responseId(body, request.params?.id);
        void this.auditService
          .create({
            actorId: request.user?.id,
            actorName: request.user?.email ?? "System",
            action,
            entity,
            entityId,
            metadata: {
              method: request.method,
              path,
              role: request.user?.role,
              label: body?.name ?? body?.email ?? body?.prescriptionNo,
              status: body?.status,
            },
          })
          .catch(() => undefined);
      }),
    );
  }
}
