import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { InvoicesController } from "./invoices.controller";
import { InvoicesService } from "./invoices.service";
import { InvoiceEntity, InvoiceSchema } from "./schemas/invoice.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: InvoiceEntity.name, schema: InvoiceSchema },
    ]),
  ],
  controllers: [InvoicesController],
  providers: [InvoicesService],
  exports: [InvoicesService],
})
export class InvoicesModule {}
