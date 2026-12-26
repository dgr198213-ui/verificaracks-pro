export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      organization_members: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          role: string;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          role: string;
          status?: string;
          created_at?: string;
        };
        Update: {
          status?: string;
        };
        Relationships: [];
      };
      user_profiles: {
        Row: {
          user_id: string;
          display_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          display_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          display_name?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspace_records: {
        Row: {
          id: string;
          organization_id: string;
          owner_id: string;
          record_type: string;
          payload: NonNullable<Json>;
          local_updated_at: string;
          server_updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id: string;
          organization_id: string;
          owner_id: string;
          record_type: string;
          payload: NonNullable<Json>;
          local_updated_at: string;
          server_updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          organization_id?: string;
          owner_id?: string;
          record_type?: string;
          payload?: NonNullable<Json>;
          local_updated_at?: string;
          server_updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          action: string;
          actor: string;
          created_at: string;
          details: NonNullable<Json>;
          entity_id: string | null;
          entity_table: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor?: string;
          created_at?: string;
          details?: NonNullable<Json>;
          entity_id?: string | null;
          entity_table: string;
          id?: string;
        };
        Update: {
          action?: string;
          actor?: string;
          created_at?: string;
          details?: NonNullable<Json>;
          entity_id?: string | null;
          entity_table?: string;
          id?: string;
        };
        Relationships: [];
      };
      calculation_checks: {
        Row: {
          check_code: string;
          check_name: string;
          created_at: string;
          criterion: string;
          demand: number | null;
          id: string;
          justification: string;
          missing_data: NonNullable<Json>;
          ratio: number | null;
          resistance: number | null;
          run_id: string;
          status: string;
          unit: string | null;
        };
        ComputedFields: never;
        Insert: {
          check_code: string;
          check_name: string;
          created_at?: string;
          criterion: string;
          demand?: number | null;
          id?: string;
          justification: string;
          missing_data?: NonNullable<Json>;
          ratio?: number | null;
          resistance?: number | null;
          run_id: string;
          status: string;
          unit?: string | null;
        };
        Update: {
          check_code?: string;
          check_name?: string;
          created_at?: string;
          criterion?: string;
          demand?: number | null;
          id?: string;
          justification?: string;
          missing_data?: NonNullable<Json>;
          ratio?: number | null;
          resistance?: number | null;
          run_id?: string;
          status?: string;
          unit?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "calculation_checks_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "calculation_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      calculation_runs: {
        Row: {
          configuration_id: string;
          created_at: string;
          engine: string;
          engine_version: string;
          id: string;
          inputs: NonNullable<Json>;
          overall_status: string;
          results: NonNullable<Json>;
          run_by: string;
          sources: NonNullable<Json>;
          units: NonNullable<Json>;
          warnings: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          configuration_id: string;
          created_at?: string;
          engine: string;
          engine_version: string;
          id?: string;
          inputs: NonNullable<Json>;
          overall_status: string;
          results: NonNullable<Json>;
          run_by?: string;
          sources?: NonNullable<Json>;
          units: NonNullable<Json>;
          warnings?: NonNullable<Json>;
        };
        Update: {
          configuration_id?: string;
          created_at?: string;
          engine?: string;
          engine_version?: string;
          id?: string;
          inputs?: NonNullable<Json>;
          overall_status?: string;
          results?: NonNullable<Json>;
          run_by?: string;
          sources?: NonNullable<Json>;
          units?: NonNullable<Json>;
          warnings?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "calculation_runs_configuration_id_fkey";
            columns: ["configuration_id"];
            isOneToOne: false;
            referencedRelation: "configurations";
            referencedColumns: ["id"];
          },
        ];
      };
      components: {
        Row: {
          component_type: string;
          created_at: string;
          geometry: NonNullable<Json>;
          id: string;
          is_demo: boolean;
          manufacturer_id: string;
          material: string | null;
          mechanical_properties: NonNullable<Json>;
          reference: string;
          revision: string;
          source_id: string | null;
          supersedes_id: string | null;
          system_id: string | null;
          updated_at: string;
          verification_status: string;
        };
        ComputedFields: never;
        Insert: {
          component_type: string;
          created_at?: string;
          geometry?: NonNullable<Json>;
          id?: string;
          is_demo?: boolean;
          manufacturer_id: string;
          material?: string | null;
          mechanical_properties?: NonNullable<Json>;
          reference: string;
          revision?: string;
          source_id?: string | null;
          supersedes_id?: string | null;
          system_id?: string | null;
          updated_at?: string;
          verification_status?: string;
        };
        Update: {
          component_type?: string;
          created_at?: string;
          geometry?: NonNullable<Json>;
          id?: string;
          is_demo?: boolean;
          manufacturer_id?: string;
          material?: string | null;
          mechanical_properties?: NonNullable<Json>;
          reference?: string;
          revision?: string;
          source_id?: string | null;
          supersedes_id?: string | null;
          system_id?: string | null;
          updated_at?: string;
          verification_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "components_manufacturer_id_fkey";
            columns: ["manufacturer_id"];
            isOneToOne: false;
            referencedRelation: "manufacturers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "components_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "evidence_sources";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "components_supersedes_id_fkey";
            columns: ["supersedes_id"];
            isOneToOne: false;
            referencedRelation: "components";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "components_system_id_fkey";
            columns: ["system_id"];
            isOneToOne: false;
            referencedRelation: "manufacturer_systems";
            referencedColumns: ["id"];
          },
        ];
      };
      configurations: {
        Row: {
          created_at: string;
          created_by: string;
          family_id: string;
          id: string;
          inputs: NonNullable<Json>;
          installation_conditions: NonNullable<Json>;
          is_demo: boolean;
          manufacturer_id: string | null;
          name: string;
          system_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          family_id: string;
          id?: string;
          inputs: NonNullable<Json>;
          installation_conditions?: NonNullable<Json>;
          is_demo?: boolean;
          manufacturer_id?: string | null;
          name: string;
          system_id?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          family_id?: string;
          id?: string;
          inputs?: NonNullable<Json>;
          installation_conditions?: NonNullable<Json>;
          is_demo?: boolean;
          manufacturer_id?: string | null;
          name?: string;
          system_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "configurations_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "system_families";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "configurations_manufacturer_id_fkey";
            columns: ["manufacturer_id"];
            isOneToOne: false;
            referencedRelation: "manufacturers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "configurations_system_id_fkey";
            columns: ["system_id"];
            isOneToOne: false;
            referencedRelation: "manufacturer_systems";
            referencedColumns: ["id"];
          },
        ];
      };
      data_conflicts: {
        Row: {
          conflict_status: string;
          created_at: string;
          id: string;
          resolution: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          source_a_id: string;
          source_b_id: string;
          subject: string;
          updated_at: string;
          value_a: string;
          value_b: string;
        };
        ComputedFields: never;
        Insert: {
          conflict_status?: string;
          created_at?: string;
          id?: string;
          resolution?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          source_a_id: string;
          source_b_id: string;
          subject: string;
          updated_at?: string;
          value_a: string;
          value_b: string;
        };
        Update: {
          conflict_status?: string;
          created_at?: string;
          id?: string;
          resolution?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          source_a_id?: string;
          source_b_id?: string;
          subject?: string;
          updated_at?: string;
          value_a?: string;
          value_b?: string;
        };
        Relationships: [
          {
            foreignKeyName: "data_conflicts_source_a_id_fkey";
            columns: ["source_a_id"];
            isOneToOne: false;
            referencedRelation: "evidence_sources";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "data_conflicts_source_b_id_fkey";
            columns: ["source_b_id"];
            isOneToOne: false;
            referencedRelation: "evidence_sources";
            referencedColumns: ["id"];
          },
        ];
      };
      evidence_sources: {
        Row: {
          application_conditions: string;
          created_at: string;
          document_id: string | null;
          id: string;
          origin_type: string;
          page: string | null;
          reference: string;
          revision: string | null;
          verification_status: string;
          verified_at: string | null;
          verifier: string | null;
        };
        ComputedFields: never;
        Insert: {
          application_conditions: string;
          created_at?: string;
          document_id?: string | null;
          id?: string;
          origin_type: string;
          page?: string | null;
          reference: string;
          revision?: string | null;
          verification_status?: string;
          verified_at?: string | null;
          verifier?: string | null;
        };
        Update: {
          application_conditions?: string;
          created_at?: string;
          document_id?: string | null;
          id?: string;
          origin_type?: string;
          page?: string | null;
          reference?: string;
          revision?: string | null;
          verification_status?: string;
          verified_at?: string | null;
          verifier?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "evidence_sources_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "technical_documents";
            referencedColumns: ["id"];
          },
        ];
      };
      load_tables: {
        Row: {
          capacity_unit: string;
          conditions: NonNullable<Json>;
          configuration: NonNullable<Json>;
          created_at: string;
          data_kind: string;
          declared_value: number;
          document_id: string | null;
          id: string;
          is_demo: boolean;
          manufacturer_id: string;
          page: string | null;
          revision: string;
          scope: string;
          source_date: string | null;
          source_id: string | null;
          supersedes_id: string | null;
          system_id: string | null;
          updated_at: string;
          verification_status: string;
        };
        ComputedFields: never;
        Insert: {
          capacity_unit: string;
          conditions?: NonNullable<Json>;
          configuration?: NonNullable<Json>;
          created_at?: string;
          data_kind?: string;
          declared_value: number;
          document_id?: string | null;
          id?: string;
          is_demo?: boolean;
          manufacturer_id: string;
          page?: string | null;
          revision: string;
          scope: string;
          source_date?: string | null;
          source_id?: string | null;
          supersedes_id?: string | null;
          system_id?: string | null;
          updated_at?: string;
          verification_status?: string;
        };
        Update: {
          capacity_unit?: string;
          conditions?: NonNullable<Json>;
          configuration?: NonNullable<Json>;
          created_at?: string;
          data_kind?: string;
          declared_value?: number;
          document_id?: string | null;
          id?: string;
          is_demo?: boolean;
          manufacturer_id?: string;
          page?: string | null;
          revision?: string;
          scope?: string;
          source_date?: string | null;
          source_id?: string | null;
          supersedes_id?: string | null;
          system_id?: string | null;
          updated_at?: string;
          verification_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "load_tables_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "technical_documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "load_tables_manufacturer_id_fkey";
            columns: ["manufacturer_id"];
            isOneToOne: false;
            referencedRelation: "manufacturers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "load_tables_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "evidence_sources";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "load_tables_supersedes_id_fkey";
            columns: ["supersedes_id"];
            isOneToOne: false;
            referencedRelation: "load_tables";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "load_tables_system_id_fkey";
            columns: ["system_id"];
            isOneToOne: false;
            referencedRelation: "manufacturer_systems";
            referencedColumns: ["id"];
          },
        ];
      };
      manufacturer_systems: {
        Row: {
          commercial_name: string;
          created_at: string;
          family_id: string;
          id: string;
          is_demo: boolean;
          manufacturer_id: string;
          model_series: string | null;
          notes: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          commercial_name: string;
          created_at?: string;
          family_id: string;
          id?: string;
          is_demo?: boolean;
          manufacturer_id: string;
          model_series?: string | null;
          notes?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          commercial_name?: string;
          created_at?: string;
          family_id?: string;
          id?: string;
          is_demo?: boolean;
          manufacturer_id?: string;
          model_series?: string | null;
          notes?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "manufacturer_systems_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "system_families";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "manufacturer_systems_manufacturer_id_fkey";
            columns: ["manufacturer_id"];
            isOneToOne: false;
            referencedRelation: "manufacturers";
            referencedColumns: ["id"];
          },
        ];
      };
      manufacturers: {
        Row: {
          brand_name: string;
          contact: string | null;
          country: string | null;
          created_at: string;
          id: string;
          is_demo: boolean;
          legal_name: string | null;
          notes: string | null;
          updated_at: string;
          verification_status: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          brand_name: string;
          contact?: string | null;
          country?: string | null;
          created_at?: string;
          id?: string;
          is_demo?: boolean;
          legal_name?: string | null;
          notes?: string | null;
          updated_at?: string;
          verification_status?: string;
          website?: string | null;
        };
        Update: {
          brand_name?: string;
          contact?: string | null;
          country?: string | null;
          created_at?: string;
          id?: string;
          is_demo?: boolean;
          legal_name?: string | null;
          notes?: string | null;
          updated_at?: string;
          verification_status?: string;
          website?: string | null;
        };
        Relationships: [];
      };
      system_families: {
        Row: {
          calculation_adapter: string | null;
          code: string;
          created_at: string;
          description: string;
          id: string;
          is_active: boolean;
          load_method: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          calculation_adapter?: string | null;
          code: string;
          created_at?: string;
          description: string;
          id?: string;
          is_active?: boolean;
          load_method: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          calculation_adapter?: string | null;
          code?: string;
          created_at?: string;
          description?: string;
          id?: string;
          is_active?: boolean;
          load_method?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      technical_documents: {
        Row: {
          created_at: string;
          document_date: string | null;
          document_status: string | null;
          document_type: string;
          file_reference: string | null;
          id: string;
          is_demo: boolean;
          issuer: string;
          manufacturer_id: string | null;
          master_location: string | null;
          page_count: number | null;
          revision: string;
          rights_usage: string | null;
          sha256: string | null;
          supersedes_id: string | null;
          system_id: string | null;
          title: string;
          updated_at: string;
          url: string | null;
          verification_status: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          document_date?: string | null;
          document_status?: string | null;
          document_type: string;
          file_reference?: string | null;
          id?: string;
          is_demo?: boolean;
          issuer: string;
          manufacturer_id?: string | null;
          master_location?: string | null;
          page_count?: number | null;
          revision: string;
          rights_usage?: string | null;
          sha256?: string | null;
          supersedes_id?: string | null;
          system_id?: string | null;
          title: string;
          updated_at?: string;
          url?: string | null;
          verification_status?: string;
        };
        Update: {
          created_at?: string;
          document_date?: string | null;
          document_status?: string | null;
          document_type?: string;
          file_reference?: string | null;
          id?: string;
          is_demo?: boolean;
          issuer?: string;
          manufacturer_id?: string | null;
          master_location?: string | null;
          page_count?: number | null;
          revision?: string;
          rights_usage?: string | null;
          sha256?: string | null;
          supersedes_id?: string | null;
          system_id?: string | null;
          title?: string;
          updated_at?: string;
          url?: string | null;
          verification_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "technical_documents_manufacturer_id_fkey";
            columns: ["manufacturer_id"];
            isOneToOne: false;
            referencedRelation: "manufacturers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "technical_documents_supersedes_id_fkey";
            columns: ["supersedes_id"];
            isOneToOne: false;
            referencedRelation: "technical_documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "technical_documents_system_id_fkey";
            columns: ["system_id"];
            isOneToOne: false;
            referencedRelation: "manufacturer_systems";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_organization: {
        Args: { p_name: string };
        Returns: { id: string; name: string }[];
      };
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

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
