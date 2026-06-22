export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      academic_records: {
        Row: {
          academic_year: string | null
          course_code: string | null
          course_name: string
          created_at: string
          credits: number | null
          grade: string | null
          id: string
          semester: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          academic_year?: string | null
          course_code?: string | null
          course_name?: string
          created_at?: string
          credits?: number | null
          grade?: string | null
          id?: string
          semester?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          academic_year?: string | null
          course_code?: string | null
          course_name?: string
          created_at?: string
          credits?: number | null
          grade?: string | null
          id?: string
          semester?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      agent_applications: {
        Row: {
          admin_notes: string | null
          agent_code: string | null
          agreement_content: string | null
          agreement_sent_at: string | null
          agreement_signed_at: string | null
          agreement_signed_ip: string | null
          certificate_url: string | null
          commission_rate: number | null
          company_name: string | null
          contact_person: string | null
          country: string | null
          created_at: string
          deleted_at: string | null
          email: string | null
          experience_years: string | null
          id: string
          kyc_documents: Json | null
          kyc_submitted_at: string | null
          message: string | null
          onboarding_status: string | null
          personal_statement: string | null
          phone: string | null
          portal_status: string | null
          program_name: string | null
          program_type: string | null
          status: string | null
          submitted_at: string | null
          updated_at: string
          user_id: string | null
          website: string | null
        }
        Insert: {
          admin_notes?: string | null
          agent_code?: string | null
          agreement_content?: string | null
          agreement_sent_at?: string | null
          agreement_signed_at?: string | null
          agreement_signed_ip?: string | null
          certificate_url?: string | null
          commission_rate?: number | null
          company_name?: string | null
          contact_person?: string | null
          country?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          experience_years?: string | null
          id?: string
          kyc_documents?: Json | null
          kyc_submitted_at?: string | null
          message?: string | null
          onboarding_status?: string | null
          personal_statement?: string | null
          phone?: string | null
          portal_status?: string | null
          program_name?: string | null
          program_type?: string | null
          status?: string | null
          submitted_at?: string | null
          updated_at?: string
          user_id?: string | null
          website?: string | null
        }
        Update: {
          admin_notes?: string | null
          agent_code?: string | null
          agreement_content?: string | null
          agreement_sent_at?: string | null
          agreement_signed_at?: string | null
          agreement_signed_ip?: string | null
          certificate_url?: string | null
          commission_rate?: number | null
          company_name?: string | null
          contact_person?: string | null
          country?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          experience_years?: string | null
          id?: string
          kyc_documents?: Json | null
          kyc_submitted_at?: string | null
          message?: string | null
          onboarding_status?: string | null
          personal_statement?: string | null
          phone?: string | null
          portal_status?: string | null
          program_name?: string | null
          program_type?: string | null
          status?: string | null
          submitted_at?: string | null
          updated_at?: string
          user_id?: string | null
          website?: string | null
        }
        Relationships: []
      }
      announcements: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          id: string
          priority: string
          published: boolean | null
          title: string
          updated_at: string
        }
        Insert: {
          content: string
          created_at?: string
          created_by?: string | null
          id?: string
          priority?: string
          published?: boolean | null
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          priority?: string
          published?: boolean | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      applications: {
        Row: {
          admin_notes: string | null
          created_at: string
          documents_submitted: boolean | null
          id: string
          personal_statement: string | null
          program_name: string
          program_type: string
          reviewed_at: string | null
          status: string
          submitted_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          documents_submitted?: boolean | null
          id?: string
          personal_statement?: string | null
          program_name: string
          program_type?: string
          reviewed_at?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          documents_submitted?: boolean | null
          id?: string
          personal_statement?: string | null
          program_name?: string
          program_type?: string
          reviewed_at?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      appointments: {
        Row: {
          created_at: string
          email: string
          id: string
          notes: string | null
          phone: string
          preferred_date: string
          preferred_time: string
          purpose: string
          status: string
          student_name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          notes?: string | null
          phone: string
          preferred_date: string
          preferred_time: string
          purpose: string
          status?: string
          student_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          notes?: string | null
          phone?: string
          preferred_date?: string
          preferred_time?: string
          purpose?: string
          status?: string
          student_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      attendance: {
        Row: {
          course_name: string
          created_at: string
          date: string
          id: string
          status: string
          user_id: string
        }
        Insert: {
          course_name?: string
          created_at?: string
          date?: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          course_name?: string
          created_at?: string
          date?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      deleted_profiles: {
        Row: {
          address: string | null
          blood_group: string | null
          children: string | null
          country: string | null
          date_of_birth: string | null
          deleted_at: string
          deleted_by: string | null
          email: string
          father_name: string | null
          first_name: string
          gender: string | null
          id: string
          last_name: string
          last_qualification: string | null
          marital_status: string | null
          mother_name: string | null
          nationality: string | null
          original_created_at: string | null
          original_user_id: string
          passport_number: string | null
          phone: string | null
          postal_code: string | null
          profile_picture_url: string | null
          religion: string | null
        }
        Insert: {
          address?: string | null
          blood_group?: string | null
          children?: string | null
          country?: string | null
          date_of_birth?: string | null
          deleted_at?: string
          deleted_by?: string | null
          email: string
          father_name?: string | null
          first_name?: string
          gender?: string | null
          id?: string
          last_name?: string
          last_qualification?: string | null
          marital_status?: string | null
          mother_name?: string | null
          nationality?: string | null
          original_created_at?: string | null
          original_user_id: string
          passport_number?: string | null
          phone?: string | null
          postal_code?: string | null
          profile_picture_url?: string | null
          religion?: string | null
        }
        Update: {
          address?: string | null
          blood_group?: string | null
          children?: string | null
          country?: string | null
          date_of_birth?: string | null
          deleted_at?: string
          deleted_by?: string | null
          email?: string
          father_name?: string | null
          first_name?: string
          gender?: string | null
          id?: string
          last_name?: string
          last_qualification?: string | null
          marital_status?: string | null
          mother_name?: string | null
          nationality?: string | null
          original_created_at?: string | null
          original_user_id?: string
          passport_number?: string | null
          phone?: string | null
          postal_code?: string | null
          profile_picture_url?: string | null
          religion?: string | null
        }
        Relationships: []
      }
      fee_payments: {
        Row: {
          amount: number
          created_at: string
          currency: string | null
          description: string
          due_date: string | null
          id: string
          paid_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          currency?: string | null
          description?: string
          due_date?: string | null
          id?: string
          paid_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string | null
          description?: string
          due_date?: string | null
          id?: string
          paid_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mail_queue: {
        Row: {
          created_at: string
          html_content: string
          id: string
          recipient_email: string
          status: string
          subject: string
        }
        Insert: {
          created_at?: string
          html_content: string
          id?: string
          recipient_email: string
          status?: string
          subject: string
        }
        Update: {
          created_at?: string
          html_content?: string
          id?: string
          recipient_email?: string
          status?: string
          subject?: string
        }
        Relationships: []
      }
      officers: {
        Row: {
          created_at: string
          designation: string
          id: string
          is_active: boolean
          name: string
          organization: string
          signature_url: string | null
          stamp_url: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          designation: string
          id?: string
          is_active?: boolean
          name: string
          organization?: string
          signature_url?: string | null
          stamp_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          designation?: string
          id?: string
          is_active?: boolean
          name?: string
          organization?: string
          signature_url?: string | null
          stamp_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      phase_notes: {
        Row: {
          agent_application_id: string
          created_at: string
          id: string
          message_text: string
          phase_identifier: string
          sender_role: string
          sender_user_id: string | null
        }
        Insert: {
          agent_application_id: string
          created_at?: string
          id?: string
          message_text: string
          phase_identifier: string
          sender_role: string
          sender_user_id?: string | null
        }
        Update: {
          agent_application_id?: string
          created_at?: string
          id?: string
          message_text?: string
          phase_identifier?: string
          sender_role?: string
          sender_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "phase_notes_agent_application_id_fkey"
            columns: ["agent_application_id"]
            isOneToOne: false
            referencedRelation: "agent_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_update_requests: {
        Row: {
          admin_notes: string | null
          created_at: string
          id: string
          requested_changes: Json
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          id?: string
          requested_changes: Json
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          id?: string
          requested_changes?: Json
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          blood_group: string | null
          children: string | null
          country: string | null
          created_at: string
          date_of_birth: string | null
          email: string
          father_name: string | null
          first_name: string
          gender: string | null
          id: string
          last_name: string
          last_qualification: string | null
          marital_status: string | null
          mother_name: string | null
          nationality: string | null
          passport_number: string | null
          phone: string | null
          postal_code: string | null
          profile_picture_url: string | null
          religion: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          address?: string | null
          blood_group?: string | null
          children?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          email: string
          father_name?: string | null
          first_name?: string
          gender?: string | null
          id?: string
          last_name?: string
          last_qualification?: string | null
          marital_status?: string | null
          mother_name?: string | null
          nationality?: string | null
          passport_number?: string | null
          phone?: string | null
          postal_code?: string | null
          profile_picture_url?: string | null
          religion?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          blood_group?: string | null
          children?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string
          father_name?: string | null
          first_name?: string
          gender?: string | null
          id?: string
          last_name?: string
          last_qualification?: string | null
          marital_status?: string | null
          mother_name?: string | null
          nationality?: string | null
          passport_number?: string | null
          phone?: string | null
          postal_code?: string | null
          profile_picture_url?: string | null
          religion?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      site_visits: {
        Row: {
          created_at: string
          id: string
          path: string
          referrer: string | null
          session_id: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          path?: string
          referrer?: string | null
          session_id: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          path?: string
          referrer?: string | null
          session_id?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      student_queries: {
        Row: {
          admin_response: string | null
          created_at: string
          id: string
          message: string
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_response?: string | null
          created_at?: string
          id?: string
          message: string
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_response?: string | null
          created_at?: string
          id?: string
          message?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      support_requests: {
        Row: {
          admin_notes: string | null
          category: string
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: string
          ticket_number: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admin_notes?: string | null
          category: string
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          status?: string
          ticket_number?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          category?: string
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string
          ticket_number?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_agent_portal: { Args: { application_id: string }; Returns: Json }
      check_duplicate_applicant: {
        Args: { _date_of_birth?: string; _passport_number?: string }
        Returns: Json
      }
      ensure_agent_application_agent_code: {
        Args: { _application_id: string; _preferred_code?: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      verify_agent_credential: {
        Args: { _credential: string }
        Returns: {
          agent_code: string
          company_name: string
          contact_person: string
          id: string
          match_type: string
          status: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "student"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "student"],
    },
  },
} as const
