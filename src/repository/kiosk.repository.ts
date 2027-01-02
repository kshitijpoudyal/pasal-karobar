import type { SupabaseClient } from "@supabase/supabase-js";

import { RepositoryError } from "@/repository/errors";
import type {
  Database,
  KioskDevice,
  KioskMenu,
  KioskOpenVisit,
  KioskPairingCode,
  KioskPaymentRequest,
  KioskTicket,
  KioskVisitWithServices,
} from "@/types/database";

type KioskFunctions = Database["public"]["Functions"];

/** Listed by name: the hash columns are not readable, so `*` would be refused. */
const DEVICE_COLUMNS =
  "id, business_id, name, pairing_expires_at, paired_at, last_seen_at, created_at";

export class KioskRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  // --- Signed-in members ---------------------------------------------------

  async listDevices(businessId: string): Promise<KioskDevice[]> {
    const { data, error } = await this.supabase
      .from("kiosk_devices")
      .select(DEVICE_COLUMNS)
      .eq("business_id", businessId)
      .order("created_at", { ascending: true });

    if (error) throw new RepositoryError(error);
    return data ?? [];
  }

  async createDevice(businessId: string, name: string): Promise<KioskPairingCode> {
    const { data, error } = await this.supabase.rpc("create_kiosk_device", {
      p_business_id: businessId,
      p_name: name,
    });
    if (error) throw new RepositoryError(error);
    return data;
  }

  async deleteDevice(id: string): Promise<void> {
    const { data, error } = await this.supabase
      .from("kiosk_devices")
      .delete()
      .eq("id", id)
      .select("id");

    if (error) throw new RepositoryError(error);
    if (!data?.length) throw new Error("Only the shop owner can disconnect a kiosk.");
  }

  async listOpenVisits(
    businessId: string,
    dateKey: string,
  ): Promise<KioskVisitWithServices[]> {
    const { data, error } = await this.supabase
      .from("kiosk_visits")
      .select("*, services:kiosk_visit_services(service_name, price, display_order)")
      .eq("business_id", businessId)
      .eq("visit_date", dateKey)
      .in("status", ["WAITING", "READY_TO_PAY"])
      .order("ticket_number", { ascending: true })
      .returns<KioskVisitWithServices[]>();

    if (error) throw new RepositoryError(error);
    return (data ?? []).map((visit) => ({
      ...visit,
      services: [...visit.services].sort((a, b) => a.display_order - b.display_order),
    }));
  }

  /** Only closes a visit that is still open, so a payment made meanwhile is kept. */
  async removeVisit(id: string): Promise<void> {
    const { data, error } = await this.supabase
      .from("kiosk_visits")
      .update({ status: "REMOVED" })
      .eq("id", id)
      .in("status", ["WAITING", "READY_TO_PAY"])
      .select("id");

    if (error) throw new RepositoryError(error);
    if (!data?.length) throw new Error("This visit is already closed.");
  }

  async recordPayment(
    args: KioskFunctions["kiosk_record_payment"]["Args"],
  ): Promise<string> {
    const { data, error } = await this.supabase.rpc("kiosk_record_payment", args);
    if (error) throw new RepositoryError(error);
    return data;
  }

  // --- The signed-out tablet -----------------------------------------------

  async pair(code: string): Promise<string> {
    const { data, error } = await this.supabase.rpc("kiosk_pair", { p_code: code });
    if (error) throw new RepositoryError(error);
    return data;
  }

  async menu(token: string): Promise<KioskMenu> {
    const { data, error } = await this.supabase.rpc("kiosk_menu", { p_token: token });
    if (error) throw new RepositoryError(error);
    return data;
  }

  async checkIn(args: KioskFunctions["kiosk_check_in"]["Args"]): Promise<KioskTicket> {
    const { data, error } = await this.supabase.rpc("kiosk_check_in", args);
    if (error) throw new RepositoryError(error);
    return data;
  }

  async openVisits(token: string): Promise<KioskOpenVisit[]> {
    const { data, error } = await this.supabase.rpc("kiosk_open_visits", {
      p_token: token,
    });
    if (error) throw new RepositoryError(error);
    return data;
  }

  async requestPayment(
    args: KioskFunctions["kiosk_request_payment"]["Args"],
  ): Promise<KioskPaymentRequest> {
    const { data, error } = await this.supabase.rpc("kiosk_request_payment", args);
    if (error) throw new RepositoryError(error);
    return data;
  }
}
