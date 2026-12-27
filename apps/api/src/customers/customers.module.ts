import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { CustomersController } from "./customers.controller";
import { CustomersService } from "./customers.service";
import { CustomerEntity, CustomerSchema } from "./schemas/customer.schema";
import {
  InvoiceEntity,
  InvoiceSchema,
} from "../invoices/schemas/invoice.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CustomerEntity.name, schema: CustomerSchema },
      { name: InvoiceEntity.name, schema: InvoiceSchema },
    ]),
  ],
  controllers: [CustomersController],
  providers: [CustomersService],
  exports: [CustomersService],
})
export class CustomersModule {}
