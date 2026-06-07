export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      expense_splits: {
        Row: {
          created_at: string;
          expense_id: string;
          id: string;
          participant_id: string;
          settled_amount: number;
          share_amount: number;
          share_percentage: number | null;
        };
        Insert: {
          created_at?: string;
          expense_id: string;
          id?: string;
          participant_id: string;
          settled_amount?: number;
          share_amount: number;
          share_percentage?: number | null;
        };
        Update: {
          created_at?: string;
          expense_id?: string;
          id?: string;
          participant_id?: string;
          settled_amount?: number;
          share_amount?: number;
          share_percentage?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "expense_splits_expense_id_fkey";
            columns: ["expense_id"];
            isOneToOne: false;
            referencedRelation: "expenses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "expense_splits_participant_id_fkey";
            columns: ["participant_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      expenses: {
        Row: {
          amount: number;
          bill_path: string | null;
          created_at: string;
          created_by: string;
          currency_code: string;
          description: string;
          expense_date: string;
          group_id: string | null;
          id: string;
          notes: string | null;
          paid_by: string;
          split_type: "equal" | "percentage" | "exact";
          updated_at: string;
        };
        Insert: {
          amount: number;
          bill_path?: string | null;
          created_at?: string;
          created_by: string;
          currency_code?: string;
          description: string;
          expense_date?: string;
          group_id?: string | null;
          id?: string;
          notes?: string | null;
          paid_by: string;
          split_type: "equal" | "percentage" | "exact";
          updated_at?: string;
        };
        Update: {
          amount?: number;
          bill_path?: string | null;
          created_at?: string;
          created_by?: string;
          currency_code?: string;
          description?: string;
          expense_date?: string;
          group_id?: string | null;
          id?: string;
          notes?: string | null;
          paid_by?: string;
          split_type?: "equal" | "percentage" | "exact";
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "expenses_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "expenses_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "expenses_paid_by_fkey";
            columns: ["paid_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      friendships: {
        Row: {
          addressee_id: string;
          created_at: string;
          id: string;
          requester_id: string;
          status: "pending" | "accepted" | "declined";
          updated_at: string;
        };
        Insert: {
          addressee_id: string;
          created_at?: string;
          id?: string;
          requester_id: string;
          status?: "pending" | "accepted" | "declined";
          updated_at?: string;
        };
        Update: {
          addressee_id?: string;
          created_at?: string;
          id?: string;
          requester_id?: string;
          status?: "pending" | "accepted" | "declined";
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "friendships_addressee_id_fkey";
            columns: ["addressee_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "friendships_requester_id_fkey";
            columns: ["requester_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_members: {
        Row: {
          group_id: string;
          id: string;
          invited_by: string | null;
          joined_at: string;
          role: "owner" | "member";
          user_id: string;
        };
        Insert: {
          group_id: string;
          id?: string;
          invited_by?: string | null;
          joined_at?: string;
          role?: "owner" | "member";
          user_id: string;
        };
        Update: {
          group_id?: string;
          id?: string;
          invited_by?: string | null;
          joined_at?: string;
          role?: "owner" | "member";
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_members_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      groups: {
        Row: {
          created_at: string;
          created_by: string;
          description: string | null;
          id: string;
          name: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by: string;
          description?: string | null;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          description?: string | null;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "groups_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          email: string;
          expense_id: string;
          full_name: string | null;
          id: string;
          preferred_currency: string;
          theme_preference: "system" | "light" | "dark";
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          email: string;
          expense_id: string;
          full_name?: string | null;
          id: string;
          preferred_currency?: string;
          theme_preference?: "system" | "light" | "dark";
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          email?: string;
          expense_id?: string;
          full_name?: string | null;
          id?: string;
          preferred_currency?: string;
          theme_preference?: "system" | "light" | "dark";
          updated_at?: string;
        };
        Relationships: [];
      };
      settlements: {
        Row: {
          amount: number;
          created_at: string;
          group_id: string | null;
          id: string;
          note: string | null;
          payer_id: string;
          receiver_id: string;
          recorded_by: string;
          settled_at: string;
        };
        Insert: {
          amount: number;
          created_at?: string;
          group_id?: string | null;
          id?: string;
          note?: string | null;
          payer_id: string;
          receiver_id: string;
          recorded_by: string;
          settled_at?: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          group_id?: string | null;
          id?: string;
          note?: string | null;
          payer_id?: string;
          receiver_id?: string;
          recorded_by?: string;
          settled_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "settlements_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "settlements_payer_id_fkey";
            columns: ["payer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "settlements_receiver_id_fkey";
            columns: ["receiver_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "settlements_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;
type DefaultSchema =
  DatabaseWithoutInternals[Extract<keyof DatabaseWithoutInternals, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer Row;
    }
    ? Row
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer Row;
      }
      ? Row
      : never
    : never;
