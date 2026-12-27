import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import {
  CustomerDocument,
  CustomerEntity,
} from "../customers/schemas/customer.schema";
import {
  PatientDocument,
  PatientEntity,
} from "../patients/schemas/patient.schema";
import {
  AppointmentDocument,
  AppointmentEntity,
} from "../appointments/schemas/appointment.schema";
import {
  ProductDocument,
  ProductEntity,
} from "../products/schemas/product.schema";
import {
  AuditLogDocument,
  AuditLogEntity,
} from "../audit/schemas/audit-log.schema";
import {
  InvoiceDocument,
  InvoiceEntity,
} from "../invoices/schemas/invoice.schema";

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(CustomerEntity.name)
    private customerModel: Model<CustomerDocument>,
    @InjectModel(PatientEntity.name)
    private patientModel: Model<PatientDocument>,
    @InjectModel(AppointmentEntity.name)
    private appointmentModel: Model<AppointmentDocument>,
    @InjectModel(ProductEntity.name)
    private productModel: Model<ProductDocument>,
    @InjectModel(AuditLogEntity.name)
    private auditLogModel: Model<AuditLogDocument>,
    @InjectModel(InvoiceEntity.name)
    private invoiceModel: Model<InvoiceDocument>,
  ) {}

  async getSummary() {
    const totalCustomers = await this.customerModel.countDocuments({
      deletedAt: null,
    });
    const totalPatients = await this.patientModel.countDocuments({
      deletedAt: null,
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todaysAppointments = await this.appointmentModel.countDocuments({
      deletedAt: null,
      date: {
        $gte: today,
        $lt: tomorrow,
      },
    });

    const upcomingAppointments = await this.appointmentModel
      .find({
        deletedAt: null,
        date: {
          $gte: today,
          $lt: tomorrow,
        },
      })
      .populate("customerId patientId clinicianId")
      .limit(5)
      .exec();

    const lowStockProducts = await this.productModel.countDocuments({
      deletedAt: null,
      type: { $ne: "Service" },
      stockQuantity: { $lte: 10 },
    });

    // Dynamic revenue calculations
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const invoicesToday = await this.invoiceModel
      .find({
        deletedAt: null,
        createdAt: { $gte: today },
      })
      .exec();
    const todayRevenue = invoicesToday.reduce(
      (sum, inv) => sum + (inv.paidAmount ?? 0),
      0,
    );

    const invoicesMonth = await this.invoiceModel
      .find({
        deletedAt: null,
        createdAt: { $gte: startOfMonth },
      })
      .exec();
    const monthlySales = invoicesMonth.reduce(
      (sum, inv) => sum + (inv.total ?? 0),
      0,
    );

    const allActiveInvoices = await this.invoiceModel
      .find({
        deletedAt: null,
      })
      .exec();
    const pendingDue = allActiveInvoices.reduce(
      (sum, inv) => sum + (inv.dueAmount ?? 0),
      0,
    );

    // Sales by Category Breakdown
    const salesByType = {
      Product: 0,
      Service: 0,
      Medicine: 0,
      Vaccine: 0,
      Food: 0,
      Surgery: 0,
      LabTest: 0,
      Grooming: 0,
      Accessory: 0,
      Package: 0,
    };

    for (const inv of allActiveInvoices) {
      for (const item of inv.lineItems || []) {
        const type = item.itemType || "Product";
        const cleanedType = type.replace(/\s+/g, ""); // e.g. 'Lab Test' -> 'LabTest'
        if (cleanedType in salesByType) {
          salesByType[cleanedType as keyof typeof salesByType] +=
            item.total ?? 0;
        } else {
          if (type.toLowerCase().includes("medic"))
            salesByType.Medicine += item.total ?? 0;
          else if (type.toLowerCase().includes("vacc"))
            salesByType.Vaccine += item.total ?? 0;
          else if (type.toLowerCase().includes("surg"))
            salesByType.Surgery += item.total ?? 0;
          else if (
            type.toLowerCase().includes("lab") ||
            type.toLowerCase().includes("test")
          )
            salesByType.LabTest += item.total ?? 0;
          else if (type.toLowerCase().includes("serv"))
            salesByType.Service += item.total ?? 0;
          else salesByType.Product += item.total ?? 0;
        }
      }
    }

    return {
      totalCustomers,
      totalPatients,
      todaysAppointments,
      lowStockProducts,
      upcomingAppointments,
      todayRevenue,
      monthlySales,
      pendingDue,
      salesByType,
    };
  }

  async getRecentActivity() {
    const logs = await this.auditLogModel
      .find()
      .sort({ createdAt: -1 })
      .limit(10)
      .exec();
    if (logs.length > 0) {
      return logs;
    }

    const appointments = await this.appointmentModel
      .find({ deletedAt: null })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("patientId customerId")
      .exec();

    return appointments.map((appointment) => ({
      action: "Scheduled",
      entity: "Appointment",
      entityId: appointment._id,
      metadata: {
        appointmentType: appointment.appointmentType,
        status: appointment.status,
      },
      createdAt: (appointment as unknown as { createdAt?: Date }).createdAt,
    }));
  }
}
