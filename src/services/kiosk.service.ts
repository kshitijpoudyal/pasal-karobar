import type { KioskRepository } from "@/repository/kiosk.repository";
import { kioskDeviceNameSchema, recordKioskPaymentSchema } from "@/services/schemas";
import type { RecordKioskPaymentInput } from "@/services/schemas";
import type {
  KioskDevice,
  KioskPairingCode,
  KioskVisitWithServices,
} from "@/types/database";

/** The shop's side of the kiosk. Who may do what is enforced in the database. */
export class KioskService {
  constructor(private readonly repository: KioskRepository) {}

  async listDevices(businessId: string): Promise<KioskDevice[]> {
    return this.repository.listDevices(businessId);
  }

  async createDevice(businessId: string, name: string): Promise<KioskPairingCode> {
    return this.repository.createDevice(businessId, kioskDeviceNameSchema.parse(name));
  }

  async deleteDevice(id: string): Promise<void> {
    return this.repository.deleteDevice(id);
  }

  async listOpenVisits(
    businessId: string,
    dateKey: string,
  ): Promise<KioskVisitWithServices[]> {
    return this.repository.listOpenVisits(businessId, dateKey);
  }

  async removeVisit(id: string): Promise<void> {
    return this.repository.removeVisit(id);
  }

  /** Adds the income entry and closes the visit together. */
  async recordPayment(input: RecordKioskPaymentInput): Promise<void> {
    const payload = recordKioskPaymentSchema.parse(input);
    await this.repository.recordPayment({
      p_visit_id: payload.visitId,
      p_payment_method_id: payload.paymentMethodId,
      p_subtotal: payload.subtotal,
      p_tip: payload.tip,
    });
  }
}
