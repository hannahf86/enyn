// Supabase database types
// Hand-written to match supabase/migrations/20261020120000_init.sql. Once the
// Supabase CLI is linked you can regenerate this with:
//   npx supabase gen types typescript --linked > lib/supabase/database.types.ts

export type ProjectPhase =
  | "discovery"
  | "design"
  | "development"
  | "testing"
  | "live";
export type ProjectStatus = "active" | "paused" | "complete";
export type TaskStatus = "todo" | "in_progress" | "done";
export type InvoiceStatus =
  | "draft"
  | "issued"
  | "due"
  | "overdue"
  | "confirm_payment"
  | "paid";
export type ApprovalState = "waiting" | "queued" | "approved";
export type ClientStatus = "active" | "archived";

type Timestamps = { created_at: string; updated_at: string };

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          studio_name: string;
          display_name: string | null;
        } & Timestamps;
        Insert: {
          id: string;
          studio_name?: string;
          display_name?: string | null;
        } & Partial<Timestamps>;
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      clients: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          contact_name: string | null;
          email: string | null;
          status: ClientStatus;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          contact_name?: string | null;
          email?: string | null;
          status?: ClientStatus;
        } & Partial<Timestamps>;
        Update: Partial<Database["public"]["Tables"]["clients"]["Insert"]>;
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          user_id: string;
          client_id: string | null;
          name: string;
          kind: string | null;
          phase: ProjectPhase;
          status: ProjectStatus;
          progress: number;
          is_live: boolean;
          retainer_minutes: number;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          client_id?: string | null;
          name: string;
          kind?: string | null;
          phase?: ProjectPhase;
          status?: ProjectStatus;
          progress?: number;
          is_live?: boolean;
          retainer_minutes?: number;
        } & Partial<Timestamps>;
        Update: Partial<Database["public"]["Tables"]["projects"]["Insert"]>;
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          client_id: string | null;
          title: string;
          status: TaskStatus;
          priority: number;
          due_date: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          client_id?: string | null;
          title: string;
          status?: TaskStatus;
          priority?: number;
          due_date?: string | null;
        } & Partial<Timestamps>;
        Update: Partial<Database["public"]["Tables"]["tasks"]["Insert"]>;
        Relationships: [];
      };
      invoices: {
        Row: {
          id: string;
          user_id: string;
          client_id: string | null;
          project_id: string | null;
          amount_pence: number;
          status: InvoiceStatus;
          issued_at: string | null;
          due_at: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          client_id?: string | null;
          project_id?: string | null;
          amount_pence: number;
          status?: InvoiceStatus;
          issued_at?: string | null;
          due_at?: string | null;
        } & Partial<Timestamps>;
        Update: Partial<Database["public"]["Tables"]["invoices"]["Insert"]>;
        Relationships: [];
      };
      time_entries: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          minutes: number;
          entry_date: string;
          note: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          minutes?: number;
          entry_date?: string;
          note?: string | null;
        } & Partial<Timestamps>;
        Update: Partial<Database["public"]["Tables"]["time_entries"]["Insert"]>;
        Relationships: [];
      };
      approvals: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          client_id: string | null;
          title: string;
          state: ApprovalState;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          client_id?: string | null;
          title: string;
          state?: ApprovalState;
        } & Partial<Timestamps>;
        Update: Partial<Database["public"]["Tables"]["approvals"]["Insert"]>;
        Relationships: [];
      };
      client_notes: {
        Row: {
          id: string;
          user_id: string;
          client_id: string | null;
          project_id: string | null;
          title: string | null;
          body: string | null;
          file_url: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          client_id?: string | null;
          project_id?: string | null;
          title?: string | null;
          body?: string | null;
          file_url?: string | null;
        } & Partial<Timestamps>;
        Update: Partial<Database["public"]["Tables"]["client_notes"]["Insert"]>;
        Relationships: [];
      };
      events: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          client_id: string | null;
          title: string;
          starts_at: string;
          duration_min: number;
          confirmed: boolean;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          client_id?: string | null;
          title: string;
          starts_at: string;
          duration_min?: number;
          confirmed?: boolean;
        } & Partial<Timestamps>;
        Update: Partial<Database["public"]["Tables"]["events"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: {
      project_phase: ProjectPhase;
      project_status: ProjectStatus;
      task_status: TaskStatus;
      invoice_status: InvoiceStatus;
      approval_state: ApprovalState;
      client_status: ClientStatus;
    };
    CompositeTypes: Record<never, never>;
  };
};

// Convenience row aliases.
export type Client = Database["public"]["Tables"]["clients"]["Row"];
export type Project = Database["public"]["Tables"]["projects"]["Row"];
export type Task = Database["public"]["Tables"]["tasks"]["Row"];
export type Invoice = Database["public"]["Tables"]["invoices"]["Row"];
export type TimeEntry = Database["public"]["Tables"]["time_entries"]["Row"];
export type Approval = Database["public"]["Tables"]["approvals"]["Row"];
export type ClientNote = Database["public"]["Tables"]["client_notes"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type StudioEvent = Database["public"]["Tables"]["events"]["Row"];
