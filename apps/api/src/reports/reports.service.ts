import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import {
  AppointmentDocument,
  AppointmentEntity,
} from "../appointments/schemas/appointment.schema";
import {
  CustomerDocument,
  CustomerEntity,
} from "../customers/schemas/customer.schema";
import {
  MedicalRecordDocument,
  MedicalRecordEntity,
} from "../medical-records/schemas/medical-record.schema";
import {
  PatientDocument,
  PatientEntity,
} from "../patients/schemas/patient.schema";
import {
  ProductDocument,
  ProductEntity,
} from "../products/schemas/product.schema";
import {
  InvoiceDocument,
  InvoiceEntity,
} from "../invoices/schemas/invoice.schema";

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(CustomerEntity.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(PatientEntity.name)
    private readonly patientModel: Model<PatientDocument>,
    @InjectModel(MedicalRecordEntity.name)
    private readonly medicalRecordModel: Model<MedicalRecordDocument>,
    @InjectModel(AppointmentEntity.name)
    private readonly appointmentModel: Model<AppointmentDocument>,
    @InjectModel(ProductEntity.name)
    private readonly productModel: Model<ProductDocument>,
    @InjectModel(InvoiceEntity.name)
    private readonly invoiceModel: Model<InvoiceDocument>,
  ) {}

  async getBasic() {
    const [
      customers,
      patients,
      records,
      appointments,
      products,
      lowStock,
      activeInvoices,
    ] = await Promise.all([
      this.customerModel.countDocuments({ deletedAt: null }),
      this.patientModel.countDocuments({ deletedAt: null }),
      this.medicalRecordModel.countDocuments({ deletedAt: null }),
      this.appointmentModel.countDocuments({ deletedAt: null }),
      this.productModel.countDocuments({ deletedAt: null }),
      this.productModel.countDocuments({
        deletedAt: null,
        category: {
          $nin: ["Service", "Consultation", "Lab Test", "Surgery", "Package"],
        },
        $expr: { $lte: ["$stockQuantity", "$lowStockThreshold"] },
      }),
      this.invoiceModel.find({ deletedAt: null }).exec(),
    ]);

    const charges = activeInvoices.reduce(
      (sum, inv) => sum + (inv.total ?? 0),
      0,
    );
    const payments = activeInvoices.reduce(
      (sum, inv) => sum + (inv.paidAmount ?? 0),
      0,
    );
    const balance = activeInvoices.reduce(
      (sum, inv) => sum + (inv.dueAmount ?? 0),
      0,
    );

    return {
      totals: {
        customers,
        patients,
        records,
        appointments,
        products,
        lowStock,
      },
      financial: {
        charges,
        payments,
        balance,
        note: "Dynamic practice financial summary calculated from active invoices.",
      },
    };
  }
}
