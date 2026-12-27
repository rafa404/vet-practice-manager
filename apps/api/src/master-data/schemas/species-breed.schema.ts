import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";

export type SpeciesBreedDocument = SpeciesBreedEntity & Document;

@Schema({ timestamps: true })
export class SpeciesBreedEntity {
  @Prop({ required: true })
  speciesName: string;

  @Prop({ required: true })
  breedName: string;

  @Prop({ default: true })
  active: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const SpeciesBreedSchema =
  SchemaFactory.createForClass(SpeciesBreedEntity);
SpeciesBreedSchema.index({ speciesName: 1, breedName: 1 }, { unique: true });
SpeciesBreedSchema.index({ speciesName: "text", breedName: "text" });
SpeciesBreedSchema.index({ active: 1, deletedAt: 1 });
