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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          body: string
          created_at: string | null
          created_by: string | null
          expires_at: string | null
          id: string
          is_pinned: boolean | null
          priority: string | null
          target_id: string | null
          target_type: string
          title: string
        }
        Insert: {
          body: string
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_pinned?: boolean | null
          priority?: string | null
          target_id?: string | null
          target_type?: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_pinned?: boolean | null
          priority?: string | null
          target_id?: string | null
          target_type?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      anomaly_log: {
        Row: {
          detected_at: string | null
          detected_value: string | null
          expected_range: string | null
          log_id: number
          record_id: string | null
          resolved: boolean | null
          resolved_at: string | null
          resolved_by: string | null
          rule_id: number | null
          severity: string | null
          target_table: string | null
        }
        Insert: {
          detected_at?: string | null
          detected_value?: string | null
          expected_range?: string | null
          log_id?: number
          record_id?: string | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          rule_id?: number | null
          severity?: string | null
          target_table?: string | null
        }
        Update: {
          detected_at?: string | null
          detected_value?: string | null
          expected_range?: string | null
          log_id?: number
          record_id?: string | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          rule_id?: number | null
          severity?: string | null
          target_table?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "anomaly_log_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anomaly_log_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "anomaly_rules"
            referencedColumns: ["rule_id"]
          },
        ]
      }
      anomaly_rules: {
        Row: {
          condition_json: Json
          is_active: boolean | null
          rule_id: number
          rule_name: string
          rule_type: string
          severity: string | null
          target_field: string
          target_table: string
        }
        Insert: {
          condition_json: Json
          is_active?: boolean | null
          rule_id?: number
          rule_name: string
          rule_type: string
          severity?: string | null
          target_field: string
          target_table: string
        }
        Update: {
          condition_json?: Json
          is_active?: boolean | null
          rule_id?: number
          rule_name?: string
          rule_type?: string
          severity?: string | null
          target_field?: string
          target_table?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          changed_fields: Json | null
          created_at: string | null
          id: number
          ip_address: string | null
          record_id: string
          table_name: string
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json | null
          created_at?: string | null
          id?: number
          ip_address?: string | null
          record_id: string
          table_name: string
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json | null
          created_at?: string | null
          id?: number
          ip_address?: string | null
          record_id?: string
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      bp_brands: {
        Row: {
          bp_id: string
          brand: string
        }
        Insert: {
          bp_id: string
          brand: string
        }
        Update: {
          bp_id?: string
          brand?: string
        }
        Relationships: [
          {
            foreignKeyName: "bp_brands_bp_id_fkey"
            columns: ["bp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      bulk_submissions: {
        Row: {
          color_id: string
          created_at: string | null
          eta: string | null
          extra_20_pct: string | null
          item_id: string
          mk_comment: string | null
          purpose: string
          season: string
          sent_date: string | null
          status: string | null
          submission_id: number
          tracking_number: string | null
        }
        Insert: {
          color_id: string
          created_at?: string | null
          eta?: string | null
          extra_20_pct?: string | null
          item_id: string
          mk_comment?: string | null
          purpose: string
          season: string
          sent_date?: string | null
          status?: string | null
          submission_id?: number
          tracking_number?: string | null
        }
        Update: {
          color_id?: string
          created_at?: string | null
          eta?: string | null
          extra_20_pct?: string | null
          item_id?: string
          mk_comment?: string | null
          purpose?: string
          season?: string
          sent_date?: string | null
          status?: string | null
          submission_id?: number
          tracking_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bulk_submissions_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
          {
            foreignKeyName: "bulk_submissions_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
        ]
      }
      business_partners: {
        Row: {
          address: string | null
          bp_id: string
          bp_level: string
          bp_type: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          country: string
          created_at: string | null
          currency: string | null
          deleted_at: string | null
          fob_port: string | null
          has_own_erp: boolean | null
          kr_display_name: string | null
          legal_name: string
          material_code_system: string | null
          parent_bp_id: string | null
          payment_terms: string | null
          payment_terms_days: number | null
          po_prefix: string | null
          solto_vendor_code: string | null
          status: string | null
          tax_id: string | null
          updated_at: string | null
          vn_display_name: string | null
          default_invoice_label: string | null
        }
        Insert: {
          address?: string | null
          bp_id: string
          bp_level: string
          bp_type: string
          contact_email?: string | null
          contact_name?: string | null
          default_invoice_label?: string | null
          contact_phone?: string | null
          country: string
          created_at?: string | null
          currency?: string | null
          deleted_at?: string | null
          fob_port?: string | null
          has_own_erp?: boolean | null
          kr_display_name?: string | null
          legal_name: string
          material_code_system?: string | null
          parent_bp_id?: string | null
          payment_terms?: string | null
          payment_terms_days?: number | null
          po_prefix?: string | null
          solto_vendor_code?: string | null
          status?: string | null
          tax_id?: string | null
          updated_at?: string | null
          vn_display_name?: string | null
        }
        Update: {
          address?: string | null
          bp_id?: string
          bp_level?: string
          bp_type?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          country?: string
          created_at?: string | null
          currency?: string | null
          deleted_at?: string | null
          fob_port?: string | null
          has_own_erp?: boolean | null
          kr_display_name?: string | null
          legal_name?: string
          material_code_system?: string | null
          parent_bp_id?: string | null
          payment_terms?: string | null
          payment_terms_days?: number | null
          po_prefix?: string | null
          solto_vendor_code?: string | null
          status?: string | null
          tax_id?: string | null
          updated_at?: string | null
          vn_display_name?: string | null
          default_invoice_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_partners_parent_bp_id_fkey"
            columns: ["parent_bp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      buying_selling: {
        Row: {
          approval_status: string | null
          approved_by: string | null
          approved_date: string | null
          brand: string
          bs_id: number
          bs_region: string
          buying_amount: number
          buying_currency: string
          color_id: string | null
          courier_fee: number | null
          created_at: string | null
          customs_fee: number | null
          deleted_at: string | null
          etd: string | null
          exchange_rate: number | null
          factory_id: string | null
          invoice_id: string | null
          item_id: string
          margin_amount: number | null
          margin_pct: number | null
          order_id: string | null
          pallet_cost: number | null
          plan_month: string | null
          qty_m: number
          selling_amount: number
          selling_currency: string
          updated_at: string | null
          vat: number | null
        }
        Insert: {
          approval_status?: string | null
          approved_by?: string | null
          approved_date?: string | null
          brand: string
          bs_id?: number
          bs_region: string
          buying_amount: number
          buying_currency: string
          color_id?: string | null
          courier_fee?: number | null
          created_at?: string | null
          customs_fee?: number | null
          deleted_at?: string | null
          etd?: string | null
          exchange_rate?: number | null
          factory_id?: string | null
          invoice_id?: string | null
          item_id: string
          margin_amount?: number | null
          margin_pct?: number | null
          order_id?: string | null
          pallet_cost?: number | null
          plan_month?: string | null
          qty_m: number
          selling_amount: number
          selling_currency?: string
          updated_at?: string | null
          vat?: number | null
        }
        Update: {
          approval_status?: string | null
          approved_by?: string | null
          approved_date?: string | null
          brand?: string
          bs_id?: number
          bs_region?: string
          buying_amount?: number
          buying_currency?: string
          color_id?: string | null
          courier_fee?: number | null
          created_at?: string | null
          customs_fee?: number | null
          deleted_at?: string | null
          etd?: string | null
          exchange_rate?: number | null
          factory_id?: string | null
          invoice_id?: string | null
          item_id?: string
          margin_amount?: number | null
          margin_pct?: number | null
          order_id?: string | null
          pallet_cost?: number | null
          plan_month?: string | null
          qty_m?: number
          selling_amount?: number
          selling_currency?: string
          updated_at?: string | null
          vat?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "buying_selling_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buying_selling_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
          {
            foreignKeyName: "buying_selling_factory_id_fkey"
            columns: ["factory_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
          {
            foreignKeyName: "buying_selling_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "buying_selling_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "buying_selling_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["order_id"]
          },
        ]
      }
      code_master: {
        Row: {
          category: string
          code: string
          created_at: string | null
          description: string | null
          extra: Json | null
          is_active: boolean | null
          label: string
          label_en: string | null
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          category: string
          code: string
          created_at?: string | null
          description?: string | null
          extra?: Json | null
          is_active?: boolean | null
          label: string
          label_en?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          category?: string
          code?: string
          created_at?: string | null
          description?: string | null
          extra?: Json | null
          is_active?: boolean | null
          label?: string
          label_en?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      color_trials: {
        Row: {
          ai_summary_kr: string | null
          approver: string | null
          brand: string
          color_id: string | null
          comment_base: string | null
          comment_general: string | null
          comment_optic: string | null
          comment_tonal: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          dev_stage: string | null
          eta: string | null
          item_id: string
          requester: string | null
          season: string
          sent_date: string | null
          status: string
          tracking_number: string | null
          trial_id: number
          trial_number: number
          trial_type: string
          updated_at: string | null
        }
        Insert: {
          ai_summary_kr?: string | null
          approver?: string | null
          brand: string
          color_id?: string | null
          comment_base?: string | null
          comment_general?: string | null
          comment_optic?: string | null
          comment_tonal?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          dev_stage?: string | null
          eta?: string | null
          item_id: string
          requester?: string | null
          season: string
          sent_date?: string | null
          status?: string
          tracking_number?: string | null
          trial_id?: number
          trial_number: number
          trial_type: string
          updated_at?: string | null
        }
        Update: {
          ai_summary_kr?: string | null
          approver?: string | null
          brand?: string
          color_id?: string | null
          comment_base?: string | null
          comment_general?: string | null
          comment_optic?: string | null
          comment_tonal?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          dev_stage?: string | null
          eta?: string | null
          item_id?: string
          requester?: string | null
          season?: string
          sent_date?: string | null
          status?: string
          tracking_number?: string | null
          trial_id?: number
          trial_number?: number
          trial_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "color_trials_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
          {
            foreignKeyName: "color_trials_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "color_trials_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
        ]
      }
      color_variant_aliases: {
        Row: {
          alias_code: string
          alias_type: string
          color_id: string
          context_id: string
          context_type: string
          created_at: string | null
          cva_id: number
        }
        Insert: {
          alias_code: string
          alias_type: string
          color_id: string
          context_id: string
          context_type: string
          created_at?: string | null
          cva_id?: number
        }
        Update: {
          alias_code?: string
          alias_type?: string
          color_id?: string
          context_id?: string
          context_type?: string
          created_at?: string | null
          cva_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "color_variant_aliases_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
        ]
      }
      color_variants: {
        Row: {
          coach_cmp: string | null
          coach_p_code: string | null
          color_id: string
          color_name_en: string
          color_name_zh_cn: string | null
          color_name_zh_tw: string | null
          created_at: string | null
          deleted_at: string | null
          item_id: string
          pantone_code: string | null
          pu_color_code: string | null
          season_expiry: string | null
          season_introduced: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          coach_cmp?: string | null
          coach_p_code?: string | null
          color_id: string
          color_name_en: string
          color_name_zh_cn?: string | null
          color_name_zh_tw?: string | null
          created_at?: string | null
          deleted_at?: string | null
          item_id: string
          pantone_code?: string | null
          pu_color_code?: string | null
          season_expiry?: string | null
          season_introduced?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          coach_cmp?: string | null
          coach_p_code?: string | null
          color_id?: string
          color_name_en?: string
          color_name_zh_cn?: string | null
          color_name_zh_tw?: string | null
          created_at?: string | null
          deleted_at?: string | null
          item_id?: string
          pantone_code?: string | null
          pu_color_code?: string | null
          season_expiry?: string | null
          season_introduced?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "color_variants_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
        ]
      }
      debit_notes: {
        Row: {
          amount: number
          created_at: string | null
          created_by: string | null
          currency: string
          debit_note_id: number
          deleted_at: string | null
          description: string | null
          from_entity_id: string
          note_type: string
          period: string | null
          status: string | null
          to_entity_id: string
          updated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          created_by?: string | null
          currency?: string
          debit_note_id?: number
          deleted_at?: string | null
          description?: string | null
          from_entity_id: string
          note_type: string
          period?: string | null
          status?: string | null
          to_entity_id: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          created_by?: string | null
          currency?: string
          debit_note_id?: number
          deleted_at?: string | null
          description?: string | null
          from_entity_id?: string
          note_type?: string
          period?: string | null
          status?: string | null
          to_entity_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "debit_notes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debit_notes_from_entity_id_fkey"
            columns: ["from_entity_id"]
            isOneToOne: false
            referencedRelation: "solto_entities"
            referencedColumns: ["entity_id"]
          },
          {
            foreignKeyName: "debit_notes_to_entity_id_fkey"
            columns: ["to_entity_id"]
            isOneToOne: false
            referencedRelation: "solto_entities"
            referencedColumns: ["entity_id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string | null
          head_user_id: string | null
          id: string
          is_active: boolean | null
          location: string | null
          name: string
          name_en: string | null
          parent_id: string | null
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          head_user_id?: string | null
          id?: string
          is_active?: boolean | null
          location?: string | null
          name: string
          name_en?: string | null
          parent_id?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          head_user_id?: string | null
          id?: string
          is_active?: boolean | null
          location?: string | null
          name?: string
          name_en?: string | null
          parent_id?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_departments_head"
            columns: ["head_user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      document_references: {
        Row: {
          created_at: string | null
          ref_id: number
          ref_type: string
          source_doc_id: string
          source_doc_type: string
          target_doc_id: string
          target_doc_type: string
        }
        Insert: {
          created_at?: string | null
          ref_id?: number
          ref_type: string
          source_doc_id: string
          source_doc_type: string
          target_doc_id: string
          target_doc_type: string
        }
        Update: {
          created_at?: string | null
          ref_id?: number
          ref_type?: string
          source_doc_id?: string
          source_doc_type?: string
          target_doc_id?: string
          target_doc_type?: string
        }
        Relationships: []
      }
      exchange_rates: {
        Row: {
          created_at: string | null
          currency: string
          date: string
          rate: number
          source: string
        }
        Insert: {
          created_at?: string | null
          currency: string
          date: string
          rate: number
          source?: string
        }
        Update: {
          created_at?: string | null
          currency?: string
          date?: string
          rate?: number
          source?: string
        }
        Relationships: []
      }
      fabric_detail_sheets: {
        Row: {
          article_name: string
          created_at: string | null
          created_by: string | null
          ex_fty_price: number | null
          fds_id: number
          fob_price: number | null
          item_id: string
          price_validity_months: number | null
          valid_from_season: string | null
        }
        Insert: {
          article_name: string
          created_at?: string | null
          created_by?: string | null
          ex_fty_price?: number | null
          fds_id?: number
          fob_price?: number | null
          item_id: string
          price_validity_months?: number | null
          valid_from_season?: string | null
        }
        Update: {
          article_name?: string
          created_at?: string | null
          created_by?: string | null
          ex_fty_price?: number | null
          fds_id?: number
          fob_price?: number | null
          item_id?: string
          price_validity_months?: number | null
          valid_from_season?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fabric_detail_sheets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fabric_detail_sheets_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
        ]
      }
      factory_details: {
        Row: {
          bp_id: string
          factory_code: string
          has_test_lab: boolean | null
          lab_certification: string | null
          location: string
          order_list_columns: number | null
          order_list_format: string | null
        }
        Insert: {
          bp_id: string
          factory_code: string
          has_test_lab?: boolean | null
          lab_certification?: string | null
          location: string
          order_list_columns?: number | null
          order_list_format?: string | null
        }
        Update: {
          bp_id?: string
          factory_code?: string
          has_test_lab?: boolean | null
          lab_certification?: string | null
          location?: string
          order_list_columns?: number | null
          order_list_format?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "factory_details_bp_id_fkey"
            columns: ["bp_id"]
            isOneToOne: true
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      fds_cnf_prices: {
        Row: {
          cnf_price: number
          destination_country: string
          fds_id: number
          transport_mode: string
        }
        Insert: {
          cnf_price: number
          destination_country: string
          fds_id: number
          transport_mode: string
        }
        Update: {
          cnf_price?: number
          destination_country?: string
          fds_id?: number
          transport_mode?: string
        }
        Relationships: [
          {
            foreignKeyName: "fds_cnf_prices_fds_id_fkey"
            columns: ["fds_id"]
            isOneToOne: false
            referencedRelation: "fabric_detail_sheets"
            referencedColumns: ["fds_id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          created_at: string | null
          description: string | null
          flag_key: string
          is_enabled: boolean | null
          target_type: string | null
          target_value: Json | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          flag_key: string
          is_enabled?: boolean | null
          target_type?: string | null
          target_value?: Json | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          flag_key?: string
          is_enabled?: boolean | null
          target_type?: string | null
          target_value?: Json | null
        }
        Relationships: []
      }
      film_orders: {
        Row: {
          color_id: string | null
          created_at: string | null
          destination: string
          erica_invoice_ref: string | null
          film_order_id: number
          film_type: string
          item_id: string
          order_date: string | null
          qty_m: number
          received_date: string | null
          ship_date: string | null
          status: string | null
          tracking_number: string | null
          updated_at: string | null
        }
        Insert: {
          color_id?: string | null
          created_at?: string | null
          destination: string
          erica_invoice_ref?: string | null
          film_order_id?: number
          film_type: string
          item_id: string
          order_date?: string | null
          qty_m: number
          received_date?: string | null
          ship_date?: string | null
          status?: string | null
          tracking_number?: string | null
          updated_at?: string | null
        }
        Update: {
          color_id?: string | null
          created_at?: string | null
          destination?: string
          erica_invoice_ref?: string | null
          film_order_id?: number
          film_type?: string
          item_id?: string
          order_date?: string | null
          qty_m?: number
          received_date?: string | null
          ship_date?: string | null
          status?: string | null
          tracking_number?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "film_orders_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
          {
            foreignKeyName: "film_orders_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
        ]
      }
      forwarder_details: {
        Row: {
          bp_id: string
          forwarder_code: string
          service_area: string | null
        }
        Insert: {
          bp_id: string
          forwarder_code: string
          service_area?: string | null
        }
        Update: {
          bp_id?: string
          forwarder_code?: string
          service_area?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "forwarder_details_bp_id_fkey"
            columns: ["bp_id"]
            isOneToOne: true
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      i18n_terms: {
        Row: {
          description: string | null
          en: string | null
          ko: string
          namespace: string
          term_key: string
          updated_at: string | null
          updated_by: string | null
          vi: string | null
          zh_cn: string | null
          zh_tw: string | null
        }
        Insert: {
          description?: string | null
          en?: string | null
          ko: string
          namespace?: string
          term_key: string
          updated_at?: string | null
          updated_by?: string | null
          vi?: string | null
          zh_cn?: string | null
          zh_tw?: string | null
        }
        Update: {
          description?: string | null
          en?: string | null
          ko?: string
          namespace?: string
          term_key?: string
          updated_at?: string | null
          updated_by?: string | null
          vi?: string | null
          zh_cn?: string | null
          zh_tw?: string | null
        }
        Relationships: []
      }
      ink_inventory: {
        Row: {
          ink_color: string
          ink_id: number
          machine_id: string
          quantity_box: number
          snapshot_date: string
          week_number: number
        }
        Insert: {
          ink_color: string
          ink_id?: number
          machine_id: string
          quantity_box: number
          snapshot_date: string
          week_number: number
        }
        Update: {
          ink_color?: string
          ink_id?: number
          machine_id?: string
          quantity_box?: number
          snapshot_date?: string
          week_number?: number
        }
        Relationships: []
      }
      inspections: {
        Row: {
          created_at: string | null
          created_by: string | null
          inspection_date: string
          inspection_id: number
          inspector_name: string | null
          inspector_type: string
          order_id: string | null
          remarks: string | null
          result: string
          shipment_id: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          inspection_date: string
          inspection_id?: number
          inspector_name?: string | null
          inspector_type: string
          order_id?: string | null
          remarks?: string | null
          result: string
          shipment_id?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          inspection_date?: string
          inspection_id?: number
          inspector_name?: string | null
          inspector_type?: string
          order_id?: string | null
          remarks?: string | null
          result?: string
          shipment_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inspections_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspections_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "inspections_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["shipment_id"]
          },
        ]
      }
      invoice_lines: {
        Row: {
          color_id: string | null
          created_at: string | null
          invoice_id: string
          item_id: string
          line_id: number
          po_number: string | null
          qty_m: number
          total_amount: number
          unit_price: number
          group_no: number | null
          group_label: string | null
          item_description_override: string | null
          color_pantone: string | null
          compensation_qty_m: number | null
          line_no: number | null
        }
        Insert: {
          color_id?: string | null
          created_at?: string | null
          invoice_id: string
          item_id: string
          line_id?: number
          po_number?: string | null
          qty_m: number
          total_amount: number
          unit_price: number
          group_no?: number | null
          group_label?: string | null
          item_description_override?: string | null
          color_pantone?: string | null
          compensation_qty_m?: number | null
          line_no?: number | null
        }
        Update: {
          color_id?: string | null
          created_at?: string | null
          invoice_id?: string
          item_id?: string
          line_id?: number
          po_number?: string | null
          qty_m?: number
          total_amount?: number
          unit_price?: number
          group_no?: number | null
          group_label?: string | null
          item_description_override?: string | null
          color_pantone?: string | null
          compensation_qty_m?: number | null
          line_no?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "invoice_lines_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
          {
            foreignKeyName: "invoice_lines_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "invoice_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
        ]
      }
      invoices: {
        Row: {
          created_at: string | null
          created_by: string | null
          currency: string
          deleted_at: string | null
          description_of_goods: string | null
          email_cc: string[] | null
          email_sent_at: string | null
          email_to: string[] | null
          entity_id: string
          gmail_message_id: string | null
          invoice_date: string
          invoice_id: string
          invoice_number: string
          invoice_type: string
          payment_due_date: string | null
          payment_terms: string | null
          pdf_storage_path: string | null
          remark: string | null
          shipment_id: string | null
          sp_id: string
          status: string | null
          total_amount: number
          updated_at: string | null
          bill_to_label: string | null
          account_bp_id: string | null
          notify_party_text: string | null
          port_of_loading: string | null
          final_destination: string | null
          carrier: string | null
          sailing_date: string | null
          lc_no_date: string | null
          lc_issuing_bank: string | null
          remarks_text: string | null
          shipping_marks: Json | null
          show_compensation_col: boolean | null
          show_sample_label: boolean | null
          show_fob_label: boolean | null
          hs_code: string | null
          freight_account_no: string | null
          metadata: Json | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          currency?: string
          deleted_at?: string | null
          description_of_goods?: string | null
          email_cc?: string[] | null
          email_sent_at?: string | null
          email_to?: string[] | null
          entity_id: string
          gmail_message_id?: string | null
          invoice_date: string
          invoice_id: string
          invoice_number: string
          invoice_type: string
          payment_due_date?: string | null
          payment_terms?: string | null
          pdf_storage_path?: string | null
          remark?: string | null
          shipment_id?: string | null
          sp_id: string
          status?: string | null
          total_amount: number
          updated_at?: string | null
          bill_to_label?: string | null
          account_bp_id?: string | null
          notify_party_text?: string | null
          port_of_loading?: string | null
          final_destination?: string | null
          carrier?: string | null
          sailing_date?: string | null
          lc_no_date?: string | null
          lc_issuing_bank?: string | null
          remarks_text?: string | null
          shipping_marks?: Json | null
          show_compensation_col?: boolean | null
          show_sample_label?: boolean | null
          show_fob_label?: boolean | null
          hs_code?: string | null
          freight_account_no?: string | null
          metadata?: Json | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          currency?: string
          deleted_at?: string | null
          description_of_goods?: string | null
          email_cc?: string[] | null
          email_sent_at?: string | null
          email_to?: string[] | null
          entity_id?: string
          gmail_message_id?: string | null
          invoice_date?: string
          invoice_id?: string
          invoice_number?: string
          invoice_type?: string
          payment_due_date?: string | null
          payment_terms?: string | null
          pdf_storage_path?: string | null
          remark?: string | null
          shipment_id?: string | null
          sp_id?: string
          status?: string | null
          total_amount?: number
          updated_at?: string | null
          bill_to_label?: string | null
          account_bp_id?: string | null
          notify_party_text?: string | null
          port_of_loading?: string | null
          final_destination?: string | null
          carrier?: string | null
          sailing_date?: string | null
          lc_no_date?: string | null
          lc_issuing_bank?: string | null
          remarks_text?: string | null
          shipping_marks?: Json | null
          show_compensation_col?: boolean | null
          show_sample_label?: boolean | null
          show_fob_label?: boolean | null
          hs_code?: string | null
          freight_account_no?: string | null
          metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "solto_entities"
            referencedColumns: ["entity_id"]
          },
          {
            foreignKeyName: "invoices_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["shipment_id"]
          },
          {
            foreignKeyName: "invoices_sp_id_fkey"
            columns: ["sp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      item_aliases: {
        Row: {
          alias_code: string | null
          alias_id: number
          alias_name: string | null
          alias_type: string
          context_id: string
          context_type: string
          created_at: string | null
          is_primary: boolean | null
          item_id: string
        }
        Insert: {
          alias_code?: string | null
          alias_id?: number
          alias_name?: string | null
          alias_type: string
          context_id: string
          context_type: string
          created_at?: string | null
          is_primary?: boolean | null
          item_id: string
        }
        Update: {
          alias_code?: string | null
          alias_id?: number
          alias_name?: string | null
          alias_type?: string
          context_id?: string
          context_type?: string
          created_at?: string | null
          is_primary?: boolean | null
          item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "item_aliases_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
        ]
      }
      items: {
        Row: {
          backing_code: string | null
          backing_type: string | null
          common_name: string
          composition: string | null
          country_of_origin: string
          created_at: string | null
          created_by: string | null
          cutable_width_cm: number | null
          deleted_at: string | null
          film_code: string | null
          full_width_cm: number | null
          has_script: string | null
          hs_code: string
          is_recycled: boolean | null
          item_id: string
          kg_per_m: number | null
          kg_per_roll: number | null
          lead_time_production_weeks: number | null
          lead_time_sample_weeks: number | null
          m_per_roll: number | null
          material_type: string
          moq_production_m: number | null
          moq_sample_m: number | null
          new_cm_number: string | null
          old_cm_number: string | null
          pattern_scale: string | null
          pdt_leadtime_weeks: number | null
          status: string | null
          thickness_mm: number | null
          updated_at: string | null
          updated_by: string | null
          weight_gsm: number | null
        }
        Insert: {
          backing_code?: string | null
          backing_type?: string | null
          common_name: string
          composition?: string | null
          country_of_origin: string
          created_at?: string | null
          created_by?: string | null
          cutable_width_cm?: number | null
          deleted_at?: string | null
          film_code?: string | null
          full_width_cm?: number | null
          has_script?: string | null
          hs_code: string
          is_recycled?: boolean | null
          item_id: string
          kg_per_m?: number | null
          kg_per_roll?: number | null
          lead_time_production_weeks?: number | null
          lead_time_sample_weeks?: number | null
          m_per_roll?: number | null
          material_type: string
          moq_production_m?: number | null
          moq_sample_m?: number | null
          new_cm_number?: string | null
          old_cm_number?: string | null
          pattern_scale?: string | null
          pdt_leadtime_weeks?: number | null
          status?: string | null
          thickness_mm?: number | null
          updated_at?: string | null
          updated_by?: string | null
          weight_gsm?: number | null
        }
        Update: {
          backing_code?: string | null
          backing_type?: string | null
          common_name?: string
          composition?: string | null
          country_of_origin?: string
          created_at?: string | null
          created_by?: string | null
          cutable_width_cm?: number | null
          deleted_at?: string | null
          film_code?: string | null
          full_width_cm?: number | null
          has_script?: string | null
          hs_code?: string
          is_recycled?: boolean | null
          item_id?: string
          kg_per_m?: number | null
          kg_per_roll?: number | null
          lead_time_production_weeks?: number | null
          lead_time_sample_weeks?: number | null
          m_per_roll?: number | null
          material_type?: string
          moq_production_m?: number | null
          moq_sample_m?: number | null
          new_cm_number?: string | null
          old_cm_number?: string | null
          pattern_scale?: string | null
          pdt_leadtime_weeks?: number | null
          status?: string | null
          thickness_mm?: number | null
          updated_at?: string | null
          updated_by?: string | null
          weight_gsm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mfa_email_codes: {
        Row: {
          attempts: number | null
          code_hash: string
          created_at: string | null
          expires_at: string
          id: string
          ip_address: string | null
          purpose: string
          used: boolean | null
          user_id: string
        }
        Insert: {
          attempts?: number | null
          code_hash: string
          created_at?: string | null
          expires_at: string
          id?: string
          ip_address?: string | null
          purpose?: string
          used?: boolean | null
          user_id: string
        }
        Update: {
          attempts?: number | null
          code_hash?: string
          created_at?: string | null
          expires_at?: string
          id?: string
          ip_address?: string | null
          purpose?: string
          used?: boolean | null
          user_id?: string
        }
        Relationships: []
      }
      ml_inventory: {
        Row: {
          color_id: string
          confirmed_date: string | null
          created_at: string | null
          deleted_at: string | null
          factory_id: string
          item_id: string
          ml_id: number
          ml_rule_applied: string | null
          original_po_qty_m: number | null
          produced_qty_m: number | null
          recolor_cost: number | null
          recolor_possible: string | null
          recolor_target_season: string | null
          remaining_qty_m: number
          season: string
          status: string | null
          updated_at: string | null
          used_qty_m: number | null
        }
        Insert: {
          color_id: string
          confirmed_date?: string | null
          created_at?: string | null
          deleted_at?: string | null
          factory_id: string
          item_id: string
          ml_id?: number
          ml_rule_applied?: string | null
          original_po_qty_m?: number | null
          produced_qty_m?: number | null
          recolor_cost?: number | null
          recolor_possible?: string | null
          recolor_target_season?: string | null
          remaining_qty_m: number
          season: string
          status?: string | null
          updated_at?: string | null
          used_qty_m?: number | null
        }
        Update: {
          color_id?: string
          confirmed_date?: string | null
          created_at?: string | null
          deleted_at?: string | null
          factory_id?: string
          item_id?: string
          ml_id?: number
          ml_rule_applied?: string | null
          original_po_qty_m?: number | null
          produced_qty_m?: number | null
          recolor_cost?: number | null
          recolor_possible?: string | null
          recolor_target_season?: string | null
          remaining_qty_m?: number
          season?: string
          status?: string | null
          updated_at?: string | null
          used_qty_m?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ml_inventory_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
          {
            foreignKeyName: "ml_inventory_factory_id_fkey"
            columns: ["factory_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
          {
            foreignKeyName: "ml_inventory_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
        ]
      }
      non_conformances: {
        Row: {
          brand: string | null
          called_out_date: string | null
          color_id: string | null
          cps_cutoff_date: string | null
          cps_invoice_id: string | null
          cps_qty_m: number | null
          cps_ship_mode: string | null
          cps_shipment_id: string | null
          created_at: string | null
          created_by: string | null
          defective_qty_m: number | null
          deleted_at: string | null
          gmail_link: string | null
          grade_a_qty_m: number | null
          informed_sp_date: string | null
          item_id: string | null
          nc_code: string
          nc_details: string | null
          nc_id: number
          nc_stage: string
          nc_type: string | null
          order_id: string | null
          order_qty_m: number | null
          result: string | null
          sp_id: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          brand?: string | null
          called_out_date?: string | null
          color_id?: string | null
          cps_cutoff_date?: string | null
          cps_invoice_id?: string | null
          cps_qty_m?: number | null
          cps_ship_mode?: string | null
          cps_shipment_id?: string | null
          created_at?: string | null
          created_by?: string | null
          defective_qty_m?: number | null
          deleted_at?: string | null
          gmail_link?: string | null
          grade_a_qty_m?: number | null
          informed_sp_date?: string | null
          item_id?: string | null
          nc_code: string
          nc_details?: string | null
          nc_id?: number
          nc_stage: string
          nc_type?: string | null
          order_id?: string | null
          order_qty_m?: number | null
          result?: string | null
          sp_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          brand?: string | null
          called_out_date?: string | null
          color_id?: string | null
          cps_cutoff_date?: string | null
          cps_invoice_id?: string | null
          cps_qty_m?: number | null
          cps_ship_mode?: string | null
          cps_shipment_id?: string | null
          created_at?: string | null
          created_by?: string | null
          defective_qty_m?: number | null
          deleted_at?: string | null
          gmail_link?: string | null
          grade_a_qty_m?: number | null
          informed_sp_date?: string | null
          item_id?: string | null
          nc_code?: string
          nc_details?: string | null
          nc_id?: number
          nc_stage?: string
          nc_type?: string | null
          order_id?: string | null
          order_qty_m?: number | null
          result?: string | null
          sp_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "non_conformances_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
          {
            foreignKeyName: "non_conformances_cps_invoice_id_fkey"
            columns: ["cps_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "non_conformances_cps_shipment_id_fkey"
            columns: ["cps_shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["shipment_id"]
          },
          {
            foreignKeyName: "non_conformances_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "non_conformances_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "non_conformances_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "non_conformances_sp_id_fkey"
            columns: ["sp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          category: string | null
          created_at: string | null
          id: string
          is_read: boolean | null
          link: string | null
          metadata: Json | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          body?: string | null
          category?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          link?: string | null
          metadata?: Json | null
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          category?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          link?: string | null
          metadata?: Json | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          created_at: string | null
          delta_detail: string | null
          event_id: number
          event_type: string
          field_changes: Json | null
          from_status: string | null
          metadata: Json | null
          notes: string | null
          order_id: string
          to_status: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          delta_detail?: string | null
          event_id?: number
          event_type: string
          field_changes?: Json | null
          from_status?: string | null
          metadata?: Json | null
          notes?: string | null
          order_id: string
          to_status?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          delta_detail?: string | null
          event_id?: number
          event_type?: string
          field_changes?: Json | null
          from_status?: string | null
          metadata?: Json | null
          notes?: string | null
          order_id?: string
          to_status?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      password_reset_tokens: {
        Row: {
          created_at: string | null
          email: string
          expires_at: string
          ip_address: string | null
          token: string
          used_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          email: string
          expires_at: string
          ip_address?: string | null
          token?: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          email?: string
          expires_at?: string
          ip_address?: string | null
          token?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "password_reset_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payables: {
        Row: {
          amount: number
          created_at: string | null
          currency: string
          due_date: string | null
          entity_id: string
          factory_id: string
          paid_amount: number | null
          payable_id: number
          production_order_id: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          currency: string
          due_date?: string | null
          entity_id: string
          factory_id: string
          paid_amount?: number | null
          payable_id?: number
          production_order_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          currency?: string
          due_date?: string | null
          entity_id?: string
          factory_id?: string
          paid_amount?: number | null
          payable_id?: number
          production_order_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payables_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "solto_entities"
            referencedColumns: ["entity_id"]
          },
          {
            foreignKeyName: "payables_factory_id_fkey"
            columns: ["factory_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
          {
            foreignKeyName: "payables_production_order_id_fkey"
            columns: ["production_order_id"]
            isOneToOne: false
            referencedRelation: "production_orders"
            referencedColumns: ["po_id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          bank_reference: string | null
          created_at: string | null
          created_by: string | null
          currency: string
          exchange_rate: number | null
          notes: string | null
          payment_date: string
          payment_id: number
          payment_method: string | null
          payment_type: string
          reference_id: number
        }
        Insert: {
          amount: number
          bank_reference?: string | null
          created_at?: string | null
          created_by?: string | null
          currency: string
          exchange_rate?: number | null
          notes?: string | null
          payment_date: string
          payment_id?: number
          payment_method?: string | null
          payment_type: string
          reference_id: number
        }
        Update: {
          amount?: number
          bank_reference?: string | null
          created_at?: string | null
          created_by?: string | null
          currency?: string
          exchange_rate?: number | null
          notes?: string | null
          payment_date?: string
          payment_id?: number
          payment_method?: string | null
          payment_type?: string
          reference_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      po_files: {
        Row: {
          brand: string | null
          collected_by_user_id: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string | null
          error_message: string | null
          file_format: string
          file_size: number | null
          gmail_message_id: string | null
          line_count: number | null
          original_filename: string
          parse_confidence: number | null
          parse_finished_at: string | null
          parse_method: string | null
          parse_result: Json | null
          parse_started_at: string | null
          po_file_id: string
          processing_log: Json
          received_at: string | null
          sender_email: string | null
          source: string
          sp_id: string | null
          status: string | null
          storage_path: string
          updated_at: string | null
        }
        Insert: {
          brand?: string | null
          collected_by_user_id?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          error_message?: string | null
          file_format: string
          file_size?: number | null
          gmail_message_id?: string | null
          line_count?: number | null
          original_filename: string
          parse_confidence?: number | null
          parse_finished_at?: string | null
          parse_method?: string | null
          parse_result?: Json | null
          parse_started_at?: string | null
          po_file_id?: string
          processing_log?: Json
          received_at?: string | null
          sender_email?: string | null
          source?: string
          sp_id?: string | null
          status?: string | null
          storage_path: string
          updated_at?: string | null
        }
        Update: {
          brand?: string | null
          collected_by_user_id?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          error_message?: string | null
          file_format?: string
          file_size?: number | null
          gmail_message_id?: string | null
          line_count?: number | null
          original_filename?: string
          parse_confidence?: number | null
          parse_finished_at?: string | null
          parse_method?: string | null
          parse_result?: Json | null
          parse_started_at?: string | null
          po_file_id?: string
          processing_log?: Json
          received_at?: string | null
          sender_email?: string | null
          source?: string
          sp_id?: string | null
          status?: string | null
          storage_path?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "po_files_confirmed_by_fkey"
            columns: ["confirmed_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "po_files_sp_id_fkey"
            columns: ["sp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      po_parse_templates: {
        Row: {
          accuracy_rate: number | null
          bp_id: string
          created_at: string | null
          field_mappings: Json
          header_skip: number | null
          last_used_at: string | null
          parse_method: string
          source_format: string
          special_rules: Json | null
          template_id: number
        }
        Insert: {
          accuracy_rate?: number | null
          bp_id: string
          created_at?: string | null
          field_mappings: Json
          header_skip?: number | null
          last_used_at?: string | null
          parse_method: string
          source_format: string
          special_rules?: Json | null
          template_id?: number
        }
        Update: {
          accuracy_rate?: number | null
          bp_id?: string
          created_at?: string | null
          field_mappings?: Json
          header_skip?: number | null
          last_used_at?: string | null
          parse_method?: string
          source_format?: string
          special_rules?: Json | null
          template_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "po_parse_templates_bp_id_fkey"
            columns: ["bp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      price_list_items: {
        Row: {
          bp_id: string | null
          destination_country: string | null
          incoterm: string | null
          item_id: string
          min_qty: number | null
          pli_id: number
          price: number
          price_list_id: string
          price_source: string
        }
        Insert: {
          bp_id?: string | null
          destination_country?: string | null
          incoterm?: string | null
          item_id: string
          min_qty?: number | null
          pli_id?: number
          price: number
          price_list_id: string
          price_source?: string
        }
        Update: {
          bp_id?: string | null
          destination_country?: string | null
          incoterm?: string | null
          item_id?: string
          min_qty?: number | null
          pli_id?: number
          price?: number
          price_list_id?: string
          price_source?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_list_items_bp_id_fkey"
            columns: ["bp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
          {
            foreignKeyName: "price_list_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "price_list_items_price_list_id_fkey"
            columns: ["price_list_id"]
            isOneToOne: false
            referencedRelation: "price_lists"
            referencedColumns: ["price_list_id"]
          },
        ]
      }
      price_lists: {
        Row: {
          created_at: string | null
          created_by: string | null
          currency: string
          description: string | null
          price_list_id: string
          price_list_type: string
          valid_from: string
          valid_to: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          currency: string
          description?: string | null
          price_list_id: string
          price_list_type: string
          valid_from: string
          valid_to?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          currency?: string
          description?: string | null
          price_list_id?: string
          price_list_type?: string
          valid_from?: string
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "price_lists_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      production_lots: {
        Row: {
          completed_date: string | null
          created_at: string | null
          lot_id: number
          lot_number: string
          post_processing_date: string | null
          process_status: string | null
          production_order_id: string
          qty_m: number
          status: string | null
        }
        Insert: {
          completed_date?: string | null
          created_at?: string | null
          lot_id?: number
          lot_number: string
          post_processing_date?: string | null
          process_status?: string | null
          production_order_id: string
          qty_m: number
          status?: string | null
        }
        Update: {
          completed_date?: string | null
          created_at?: string | null
          lot_id?: number
          lot_number?: string
          post_processing_date?: string | null
          process_status?: string | null
          production_order_id?: string
          qty_m?: number
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "production_lots_production_order_id_fkey"
            columns: ["production_order_id"]
            isOneToOne: false
            referencedRelation: "production_orders"
            referencedColumns: ["po_id"]
          },
        ]
      }
      production_orders: {
        Row: {
          approval_chain: string | null
          color_id: string | null
          created_at: string | null
          deleted_at: string | null
          factory_id: string
          issued_by: string | null
          issued_date: string | null
          item_id: string | null
          order_id: string | null
          po_id: string
          remarks: string | null
          status: string | null
          stock_qty_m: number | null
          total_qty_m: number | null
          updated_at: string | null
          vn_handler: string | null
          attn_override: string | null
          season: string | null
          delivery_to: string | null
          payment_terms_code: string | null
          packing_note: string | null
          color_std_note: string | null
          non_phthalate: boolean | null
          pdf_storage_path: string | null
          email_sent_at: string | null
          email_to: string[] | null
          email_cc: string[] | null
          gmail_message_id: string | null
        }
        Insert: {
          approval_chain?: string | null
          color_id?: string | null
          created_at?: string | null
          deleted_at?: string | null
          factory_id: string
          issued_by?: string | null
          issued_date?: string | null
          item_id?: string | null
          order_id?: string | null
          po_id: string
          remarks?: string | null
          status?: string | null
          stock_qty_m?: number | null
          total_qty_m?: number | null
          updated_at?: string | null
          vn_handler?: string | null
          attn_override?: string | null
          season?: string | null
          delivery_to?: string | null
          payment_terms_code?: string | null
          packing_note?: string | null
          color_std_note?: string | null
          non_phthalate?: boolean | null
          pdf_storage_path?: string | null
          email_sent_at?: string | null
          email_to?: string[] | null
          email_cc?: string[] | null
          gmail_message_id?: string | null
        }
        Update: {
          approval_chain?: string | null
          color_id?: string | null
          created_at?: string | null
          deleted_at?: string | null
          factory_id?: string
          issued_by?: string | null
          issued_date?: string | null
          item_id?: string | null
          order_id?: string | null
          po_id?: string
          remarks?: string | null
          status?: string | null
          stock_qty_m?: number | null
          total_qty_m?: number | null
          updated_at?: string | null
          vn_handler?: string | null
          attn_override?: string | null
          season?: string | null
          delivery_to?: string | null
          payment_terms_code?: string | null
          packing_note?: string | null
          color_std_note?: string | null
          non_phthalate?: boolean | null
          pdf_storage_path?: string | null
          email_sent_at?: string | null
          email_to?: string[] | null
          email_cc?: string[] | null
          gmail_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "production_orders_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
          {
            foreignKeyName: "production_orders_factory_id_fkey"
            columns: ["factory_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
          {
            foreignKeyName: "production_orders_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_orders_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "production_orders_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "production_orders_vn_handler_fkey"
            columns: ["vn_handler"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      production_order_lines: {
        Row: {
          line_id: number
          po_id: string
          group_no: number
          description_category: string | null
          item_id: string
          color_id: string
          qty_m: number
          stock_qty_m: number
          unit_price: number | null
          unit_price_term_code: string | null
          currency: string
          line_amount: number | null
          line_no: number
          created_at: string | null
        }
        Insert: {
          line_id?: number
          po_id: string
          group_no?: number
          description_category?: string | null
          item_id: string
          color_id: string
          qty_m: number
          stock_qty_m?: number
          unit_price?: number | null
          unit_price_term_code?: string | null
          currency?: string
          line_no?: number
          created_at?: string | null
        }
        Update: {
          line_id?: number
          po_id?: string
          group_no?: number
          description_category?: string | null
          item_id?: string
          color_id?: string
          qty_m?: number
          stock_qty_m?: number
          unit_price?: number | null
          unit_price_term_code?: string | null
          currency?: string
          line_no?: number
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "production_order_lines_po_id_fkey"
            columns: ["po_id"]
            referencedRelation: "production_orders"
            referencedColumns: ["po_id"]
          },
        ]
      }
      production_order_remarks: {
        Row: {
          remark_id: number
          po_id: string
          seq: number
          text: string
          is_warning: boolean | null
        }
        Insert: {
          remark_id?: number
          po_id: string
          seq: number
          text: string
          is_warning?: boolean | null
        }
        Update: {
          remark_id?: number
          po_id?: string
          seq?: number
          text?: string
          is_warning?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "production_order_remarks_po_id_fkey"
            columns: ["po_id"]
            referencedRelation: "production_orders"
            referencedColumns: ["po_id"]
          },
        ]
      }
      receivables: {
        Row: {
          amount: number
          created_at: string | null
          currency: string
          due_date: string
          entity_id: string
          invoice_id: string
          paid_amount: number | null
          receivable_id: number
          sp_id: string
          status: string | null
          updated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          currency?: string
          due_date: string
          entity_id: string
          invoice_id: string
          paid_amount?: number | null
          receivable_id?: number
          sp_id: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          currency?: string
          due_date?: string
          entity_id?: string
          invoice_id?: string
          paid_amount?: number | null
          receivable_id?: number
          sp_id?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "receivables_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "solto_entities"
            referencedColumns: ["entity_id"]
          },
          {
            foreignKeyName: "receivables_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "receivables_sp_id_fkey"
            columns: ["sp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      sales_orders: {
        Row: {
          actual_ship_date: string | null
          brand: string
          buying_currency: string | null
          buying_price: number | null
          chemical_test: string | null
          color_id: string
          confirmed_xmill: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          development_status: string | null
          division: string | null
          factory_id: string | null
          factory_price: number | null
          intro_blanket: string | null
          invoice_number: string | null
          item_code: string | null
          item_id: string
          lead_time_weeks: number | null
          ml_flag: boolean | null
          ml_source: string | null
          open_qty_m: number | null
          order_date: string | null
          order_id: string
          order_priority: string | null
          order_qty_m: number
          order_type: string | null
          packing_status: string | null
          physical_test: string | null
          pi_issued: boolean | null
          pi_issued_date: string | null
          pi_number: string | null
          plan_month: string | null
          po_number: string
          season: string | null
          selling_currency: string | null
          selling_price: number | null
          ship_mode: string | null
          ship_to_country: string | null
          ship_to_destination: string | null
          shipped_qty_m: number | null
          sp_id: string
          sp_request_date: string | null
          status: string | null
          stpo_number: string | null
          surcharge: number | null
          tc_number: string | null
          tooling_cost: number | null
          unit: string | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          actual_ship_date?: string | null
          brand: string
          buying_currency?: string | null
          buying_price?: number | null
          chemical_test?: string | null
          color_id: string
          confirmed_xmill?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          development_status?: string | null
          division?: string | null
          factory_id?: string | null
          factory_price?: number | null
          intro_blanket?: string | null
          invoice_number?: string | null
          item_code?: string | null
          item_id: string
          lead_time_weeks?: number | null
          ml_flag?: boolean | null
          ml_source?: string | null
          open_qty_m?: number | null
          order_date?: string | null
          order_id: string
          order_priority?: string | null
          order_qty_m: number
          order_type?: string | null
          packing_status?: string | null
          physical_test?: string | null
          pi_issued?: boolean | null
          pi_issued_date?: string | null
          pi_number?: string | null
          plan_month?: string | null
          po_number: string
          season?: string | null
          selling_currency?: string | null
          selling_price?: number | null
          ship_mode?: string | null
          ship_to_country?: string | null
          ship_to_destination?: string | null
          shipped_qty_m?: number | null
          sp_id: string
          sp_request_date?: string | null
          status?: string | null
          stpo_number?: string | null
          surcharge?: number | null
          tc_number?: string | null
          tooling_cost?: number | null
          unit?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          actual_ship_date?: string | null
          brand?: string
          buying_currency?: string | null
          buying_price?: number | null
          chemical_test?: string | null
          color_id?: string
          confirmed_xmill?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          development_status?: string | null
          division?: string | null
          factory_id?: string | null
          factory_price?: number | null
          intro_blanket?: string | null
          invoice_number?: string | null
          item_code?: string | null
          item_id?: string
          lead_time_weeks?: number | null
          ml_flag?: boolean | null
          ml_source?: string | null
          open_qty_m?: number | null
          order_date?: string | null
          order_id?: string
          order_priority?: string | null
          order_qty_m?: number
          order_type?: string | null
          packing_status?: string | null
          physical_test?: string | null
          pi_issued?: boolean | null
          pi_issued_date?: string | null
          pi_number?: string | null
          plan_month?: string | null
          po_number?: string
          season?: string | null
          selling_currency?: string | null
          selling_price?: number | null
          ship_mode?: string | null
          ship_to_country?: string | null
          ship_to_destination?: string | null
          shipped_qty_m?: number | null
          sp_id?: string
          sp_request_date?: string | null
          status?: string | null
          stpo_number?: string | null
          surcharge?: number | null
          tc_number?: string | null
          tooling_cost?: number | null
          unit?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_orders_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
          {
            foreignKeyName: "sales_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_orders_factory_id_fkey"
            columns: ["factory_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
          {
            foreignKeyName: "sales_orders_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "sales_orders_sp_id_fkey"
            columns: ["sp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
          {
            foreignKeyName: "sales_orders_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sample_orders: {
        Row: {
          actual_stock: number | null
          allocation_status: string | null
          color_id: string
          created_at: string | null
          ecv_updated: boolean | null
          etd: string | null
          item_id: string
          po_code: string | null
          sample_id: number
          season: string | null
          sp_id: string | null
          sr_number: string | null
          sr_stock: number | null
        }
        Insert: {
          actual_stock?: number | null
          allocation_status?: string | null
          color_id: string
          created_at?: string | null
          ecv_updated?: boolean | null
          etd?: string | null
          item_id: string
          po_code?: string | null
          sample_id?: number
          season?: string | null
          sp_id?: string | null
          sr_number?: string | null
          sr_stock?: number | null
        }
        Update: {
          actual_stock?: number | null
          allocation_status?: string | null
          color_id?: string
          created_at?: string | null
          ecv_updated?: boolean | null
          etd?: string | null
          item_id?: string
          po_code?: string | null
          sample_id?: number
          season?: string | null
          sp_id?: string | null
          sr_number?: string | null
          sr_stock?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sample_orders_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
          {
            foreignKeyName: "sample_orders_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "sample_orders_sp_id_fkey"
            columns: ["sp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      shipment_lines: {
        Row: {
          color_id: string
          created_at: string | null
          item_id: string
          line_id: number
          order_id: string
          qty_m: number
          rolls: number | null
          shipment_id: string
          total_amount: number | null
          unit_price: number | null
        }
        Insert: {
          color_id: string
          created_at?: string | null
          item_id: string
          line_id?: number
          order_id: string
          qty_m: number
          rolls?: number | null
          shipment_id: string
          total_amount?: number | null
          unit_price?: number | null
        }
        Update: {
          color_id?: string
          created_at?: string | null
          item_id?: string
          line_id?: number
          order_id?: string
          qty_m?: number
          rolls?: number | null
          shipment_id?: string
          total_amount?: number | null
          unit_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "shipment_lines_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
          {
            foreignKeyName: "shipment_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "shipment_lines_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sales_orders"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "shipment_lines_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["shipment_id"]
          },
        ]
      }
      shipments: {
        Row: {
          account_bp_id: string | null
          actual_ship_date: string | null
          bl_number: string | null
          bl_type: string | null
          brand: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          description_of_goods: string | null
          entity_id: string
          eta: string | null
          etd: string | null
          forwarder_id: string | null
          freight_terms: string | null
          gross_weight_kg: number | null
          on_behalf_of: string | null
          ship_mode: string
          shipment_id: string
          shipment_type: string
          sp_id: string
          status: string | null
          total_qty_m: number | null
          total_rolls: number | null
          updated_at: string | null
          volume_cbm: number | null
        }
        Insert: {
          account_bp_id?: string | null
          actual_ship_date?: string | null
          bl_number?: string | null
          bl_type?: string | null
          brand?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          description_of_goods?: string | null
          entity_id: string
          eta?: string | null
          etd?: string | null
          forwarder_id?: string | null
          freight_terms?: string | null
          gross_weight_kg?: number | null
          on_behalf_of?: string | null
          ship_mode: string
          shipment_id: string
          shipment_type: string
          sp_id: string
          status?: string | null
          total_qty_m?: number | null
          total_rolls?: number | null
          updated_at?: string | null
          volume_cbm?: number | null
        }
        Update: {
          account_bp_id?: string | null
          actual_ship_date?: string | null
          bl_number?: string | null
          bl_type?: string | null
          brand?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          description_of_goods?: string | null
          entity_id?: string
          eta?: string | null
          etd?: string | null
          forwarder_id?: string | null
          freight_terms?: string | null
          gross_weight_kg?: number | null
          on_behalf_of?: string | null
          ship_mode?: string
          shipment_id?: string
          shipment_type?: string
          sp_id?: string
          status?: string | null
          total_qty_m?: number | null
          total_rolls?: number | null
          updated_at?: string | null
          volume_cbm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "shipments_account_bp_id_fkey"
            columns: ["account_bp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
          {
            foreignKeyName: "shipments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "solto_entities"
            referencedColumns: ["entity_id"]
          },
          {
            foreignKeyName: "shipments_forwarder_id_fkey"
            columns: ["forwarder_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
          {
            foreignKeyName: "shipments_sp_id_fkey"
            columns: ["sp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      shipping_schedules: {
        Row: {
          bp_id: string
          cutoff_day: string
          cutoff_time: string | null
          destination: string
          etd_day: string
          forwarder_id: string | null
          remark: string | null
          schedule_id: number
          ship_mode: string | null
          transit_days_max: number | null
          transit_days_min: number
        }
        Insert: {
          bp_id: string
          cutoff_day: string
          cutoff_time?: string | null
          destination: string
          etd_day: string
          forwarder_id?: string | null
          remark?: string | null
          schedule_id?: number
          ship_mode?: string | null
          transit_days_max?: number | null
          transit_days_min: number
        }
        Update: {
          bp_id?: string
          cutoff_day?: string
          cutoff_time?: string | null
          destination?: string
          etd_day?: string
          forwarder_id?: string | null
          remark?: string | null
          schedule_id?: number
          ship_mode?: string | null
          transit_days_max?: number | null
          transit_days_min?: number
        }
        Relationships: [
          {
            foreignKeyName: "shipping_schedules_bp_id_fkey"
            columns: ["bp_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
          {
            foreignKeyName: "shipping_schedules_forwarder_id_fkey"
            columns: ["forwarder_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      solto_entities: {
        Row: {
          address: string | null
          bank_account: string | null
          entity_id: string
          entity_type: string
          functional_currency: string
          legal_name: string
          routing_rule: string | null
          tax_id: string | null
          bank_name: string | null
          bank_branch: string | null
          bank_address: string | null
          bank_account_no: string | null
          swift_code: string | null
          director_name: string | null
          director_title: string | null
          signature_image_path: string | null
        }
        Insert: {
          address?: string | null
          bank_account?: string | null
          entity_id: string
          entity_type: string
          functional_currency: string
          legal_name: string
          routing_rule?: string | null
          tax_id?: string | null
          bank_name?: string | null
          bank_branch?: string | null
          bank_address?: string | null
          bank_account_no?: string | null
          swift_code?: string | null
          director_name?: string | null
          director_title?: string | null
          signature_image_path?: string | null
        }
        Update: {
          address?: string | null
          bank_account?: string | null
          entity_id?: string
          entity_type?: string
          functional_currency?: string
          legal_name?: string
          routing_rule?: string | null
          tax_id?: string | null
          bank_name?: string | null
          bank_branch?: string | null
          bank_address?: string | null
          bank_account_no?: string | null
          swift_code?: string | null
          director_name?: string | null
          director_title?: string | null
          signature_image_path?: string | null
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string | null
          updated_by: string | null
          value: Json
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value: Json
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "system_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      test_results: {
        Row: {
          abrasion_taber: string | null
          bally_flex: string | null
          brand: string
          clarification: string | null
          color_fastness_crocking: string | null
          color_fastness_water: string | null
          color_id: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          issue_date: string | null
          item_id: string
          notes: string | null
          overall_result: string
          phenollic_yellowing: string | null
          report_number: string | null
          request_date: string | null
          test_category: string
          test_id: number
          test_lab: string
          tong_tear: string | null
          trial_number: number | null
        }
        Insert: {
          abrasion_taber?: string | null
          bally_flex?: string | null
          brand: string
          clarification?: string | null
          color_fastness_crocking?: string | null
          color_fastness_water?: string | null
          color_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          issue_date?: string | null
          item_id: string
          notes?: string | null
          overall_result?: string
          phenollic_yellowing?: string | null
          report_number?: string | null
          request_date?: string | null
          test_category: string
          test_id?: number
          test_lab: string
          tong_tear?: string | null
          trial_number?: number | null
        }
        Update: {
          abrasion_taber?: string | null
          bally_flex?: string | null
          brand?: string
          clarification?: string | null
          color_fastness_crocking?: string | null
          color_fastness_water?: string | null
          color_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          issue_date?: string | null
          item_id?: string
          notes?: string | null
          overall_result?: string
          phenollic_yellowing?: string | null
          report_number?: string | null
          request_date?: string | null
          test_category?: string
          test_id?: number
          test_lab?: string
          tong_tear?: string | null
          trial_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "test_results_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "color_variants"
            referencedColumns: ["color_id"]
          },
          {
            foreignKeyName: "test_results_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_results_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["item_id"]
          },
        ]
      }
      token_dictionary: {
        Row: {
          canonical_form: string | null
          category: string
          is_active: boolean | null
          priority: number | null
          synonyms: Json | null
          token: string
          token_id: number
        }
        Insert: {
          canonical_form?: string | null
          category: string
          is_active?: boolean | null
          priority?: number | null
          synonyms?: Json | null
          token: string
          token_id?: number
        }
        Update: {
          canonical_form?: string | null
          category?: string
          is_active?: boolean | null
          priority?: number | null
          synonyms?: Json | null
          token?: string
          token_id?: number
        }
        Relationships: []
      }
      user_audit_events: {
        Row: {
          created_at: string | null
          event_type: string
          id: string
          ip_address: string | null
          metadata: Json | null
          performed_by: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          event_type: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          performed_by?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          event_type?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          performed_by?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_audit_events_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_audit_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_gmail_credentials: {
        Row: {
          access_token_enc: string
          created_at: string
          expires_at: string
          failed_count: number
          gmail_email: string
          history_id: string | null
          is_active: boolean
          last_error: string | null
          last_message_id: string | null
          last_synced_at: string | null
          refresh_token_enc: string
          scopes: string[]
          sync_label: string | null
          sync_query: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token_enc: string
          created_at?: string
          expires_at: string
          failed_count?: number
          gmail_email: string
          history_id?: string | null
          is_active?: boolean
          last_error?: string | null
          last_message_id?: string | null
          last_synced_at?: string | null
          refresh_token_enc: string
          scopes: string[]
          sync_label?: string | null
          sync_query?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token_enc?: string
          created_at?: string
          expires_at?: string
          failed_count?: number
          gmail_email?: string
          history_id?: string | null
          is_active?: boolean
          last_error?: string | null
          last_message_id?: string | null
          last_synced_at?: string | null
          refresh_token_enc?: string
          scopes?: string[]
          sync_label?: string | null
          sync_query?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          approval_status: string | null
          approved_at: string | null
          approved_by: string | null
          avatar_url: string | null
          created_at: string | null
          deactivated_at: string | null
          deactivated_by: string | null
          deactivation_reason: string | null
          deleted_at: string | null
          department_id: string | null
          display_name: string | null
          email: string
          id: string
          is_active: boolean | null
          job_title: string | null
          last_login_at: string | null
          locale: string | null
          location: string | null
          mfa_backup_codes: string[] | null
          mfa_email_enabled: boolean | null
          mfa_enabled: boolean | null
          mfa_enrolled_at: string | null
          mfa_required: boolean | null
          mfa_secret: string | null
          mfa_setup_completed_at: string | null
          mfa_totp_enabled: boolean | null
          notification_settings: Json | null
          phone: string | null
          rejection_reason: string | null
          role: string
          timezone: string | null
          ui_settings: Json | null
          updated_at: string | null
        }
        Insert: {
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          created_at?: string | null
          deactivated_at?: string | null
          deactivated_by?: string | null
          deactivation_reason?: string | null
          deleted_at?: string | null
          department_id?: string | null
          display_name?: string | null
          email: string
          id: string
          is_active?: boolean | null
          job_title?: string | null
          last_login_at?: string | null
          locale?: string | null
          location?: string | null
          mfa_backup_codes?: string[] | null
          mfa_email_enabled?: boolean | null
          mfa_enabled?: boolean | null
          mfa_enrolled_at?: string | null
          mfa_required?: boolean | null
          mfa_secret?: string | null
          mfa_setup_completed_at?: string | null
          mfa_totp_enabled?: boolean | null
          notification_settings?: Json | null
          phone?: string | null
          rejection_reason?: string | null
          role?: string
          timezone?: string | null
          ui_settings?: Json | null
          updated_at?: string | null
        }
        Update: {
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          created_at?: string | null
          deactivated_at?: string | null
          deactivated_by?: string | null
          deactivation_reason?: string | null
          deleted_at?: string | null
          department_id?: string | null
          display_name?: string | null
          email?: string
          id?: string
          is_active?: boolean | null
          job_title?: string | null
          last_login_at?: string | null
          locale?: string | null
          location?: string | null
          mfa_backup_codes?: string[] | null
          mfa_email_enabled?: boolean | null
          mfa_enabled?: boolean | null
          mfa_enrolled_at?: string | null
          mfa_required?: boolean | null
          mfa_secret?: string | null
          mfa_setup_completed_at?: string | null
          mfa_totp_enabled?: boolean | null
          notification_settings?: Json | null
          phone?: string | null
          rejection_reason?: string | null
          role?: string
          timezone?: string | null
          ui_settings?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_deactivated_by_fkey"
            columns: ["deactivated_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_profiles_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      vessel_schedules: {
        Row: {
          created_at: string | null
          eta: string | null
          etd: string
          forwarder_id: string | null
          route: string | null
          vessel_id: number
          vessel_name: string | null
          year_month: string
        }
        Insert: {
          created_at?: string | null
          eta?: string | null
          etd: string
          forwarder_id?: string | null
          route?: string | null
          vessel_id?: number
          vessel_name?: string | null
          year_month: string
        }
        Update: {
          created_at?: string | null
          eta?: string | null
          etd?: string
          forwarder_id?: string | null
          route?: string | null
          vessel_id?: number
          vessel_name?: string | null
          year_month?: string
        }
        Relationships: [
          {
            foreignKeyName: "vessel_schedules_forwarder_id_fkey"
            columns: ["forwarder_id"]
            isOneToOne: false
            referencedRelation: "business_partners"
            referencedColumns: ["bp_id"]
          },
        ]
      }
      color_standards: {
        Row: {
          std_id: number
          item_id: string
          color_id: string | null
          raw_color_name: string | null
          status: string
          approval_date: string | null
          approval_from: string | null
          carry_over_from_season: string | null
          trial_no: number | null
          submit_date: string | null
          approval_scan_path: string | null
          approval_swatch_path: string | null
          mill: string | null
          factory_dispatched: boolean | null
          factory_dispatch_date: string | null
          factory_dispatch_method: string | null
          variant_type: string | null
          same_face_as: string | null
          mk_ny_comment: string | null
          mk_ny_comment_ko: string | null
          internal_comment: string | null
          additional_comments: string | null
          std_location: string | null
          extra_cuttings_qty: number | null
          created_at: string | null
          updated_at: string | null
          deleted_at: string | null
        }
        Insert: {
          std_id?: number
          item_id: string
          color_id?: string | null
          raw_color_name?: string | null
          status: string
          approval_date?: string | null
          approval_from?: string | null
          carry_over_from_season?: string | null
          trial_no?: number | null
          submit_date?: string | null
          approval_scan_path?: string | null
          approval_swatch_path?: string | null
          mill?: string | null
          factory_dispatched?: boolean | null
          factory_dispatch_date?: string | null
          factory_dispatch_method?: string | null
          variant_type?: string | null
          same_face_as?: string | null
          mk_ny_comment?: string | null
          mk_ny_comment_ko?: string | null
          internal_comment?: string | null
          additional_comments?: string | null
          std_location?: string | null
          extra_cuttings_qty?: number | null
          created_at?: string | null
          updated_at?: string | null
          deleted_at?: string | null
        }
        Update: {
          std_id?: number
          item_id?: string
          color_id?: string | null
          raw_color_name?: string | null
          status?: string
          approval_date?: string | null
          approval_from?: string | null
          carry_over_from_season?: string | null
          trial_no?: number | null
          submit_date?: string | null
          approval_scan_path?: string | null
          approval_swatch_path?: string | null
          mill?: string | null
          factory_dispatched?: boolean | null
          factory_dispatch_date?: string | null
          factory_dispatch_method?: string | null
          variant_type?: string | null
          same_face_as?: string | null
          mk_ny_comment?: string | null
          mk_ny_comment_ko?: string | null
          internal_comment?: string | null
          additional_comments?: string | null
          std_location?: string | null
          extra_cuttings_qty?: number | null
          created_at?: string | null
          updated_at?: string | null
          deleted_at?: string | null
        }
        Relationships: []
      }
      development_charts: {
        Row: {
          dev_id: number
          request_date: string
          season: string
          brand: string
          category: string | null
          print_orientation: string | null
          requester: string | null
          fds_link: string | null
          is_mkt: boolean | null
          projection: string | null
          item_id: string | null
          item_name_raw: string | null
          quality: string | null
          color_name: string | null
          color_std_pantone: string | null
          working_factory: string | null
          status: string
          latest_trial_no: number | null
          latest_etd: string | null
          trial_count: number | null
          comments: string | null
          internal_comment: string | null
          created_at: string | null
          updated_at: string | null
          deleted_at: string | null
        }
        Insert: {
          dev_id?: number
          request_date: string
          season: string
          brand?: string
          category?: string | null
          print_orientation?: string | null
          requester?: string | null
          fds_link?: string | null
          is_mkt?: boolean | null
          projection?: string | null
          item_id?: string | null
          item_name_raw?: string | null
          quality?: string | null
          color_name?: string | null
          color_std_pantone?: string | null
          working_factory?: string | null
          status: string
          latest_trial_no?: number | null
          latest_etd?: string | null
          trial_count?: number | null
          comments?: string | null
          internal_comment?: string | null
          created_at?: string | null
          updated_at?: string | null
          deleted_at?: string | null
        }
        Update: {
          dev_id?: number
          request_date?: string
          season?: string
          brand?: string
          category?: string | null
          print_orientation?: string | null
          requester?: string | null
          fds_link?: string | null
          is_mkt?: boolean | null
          projection?: string | null
          item_id?: string | null
          item_name_raw?: string | null
          quality?: string | null
          color_name?: string | null
          color_std_pantone?: string | null
          working_factory?: string | null
          status?: string
          latest_trial_no?: number | null
          latest_etd?: string | null
          trial_count?: number | null
          comments?: string | null
          internal_comment?: string | null
          created_at?: string | null
          updated_at?: string | null
          deleted_at?: string | null
        }
        Relationships: []
      }
      development_trials: {
        Row: {
          trial_id: number
          dev_id: number
          trial_no: number
          submit_date: string | null
          comment_en: string | null
          comment_ko: string | null
          result: string | null
          rejection_reason: string | null
          created_at: string | null
        }
        Insert: {
          trial_id?: number
          dev_id: number
          trial_no: number
          submit_date?: string | null
          comment_en?: string | null
          comment_ko?: string | null
          result?: string | null
          rejection_reason?: string | null
          created_at?: string | null
        }
        Update: {
          trial_id?: number
          dev_id?: number
          trial_no?: number
          submit_date?: string | null
          comment_en?: string | null
          comment_ko?: string | null
          result?: string | null
          rejection_reason?: string | null
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "development_trials_dev_id_fkey"
            columns: ["dev_id"]
            referencedRelation: "development_charts"
            referencedColumns: ["dev_id"]
          },
        ]
      }
      pdt_following: {
        Row: {
          pdt_id: number
          cmp: string
          cm_code: string
          cm_description: string | null
          color_full: string | null
          p_code: string | null
          scale: string | null
          has_script: boolean | null
          thickness_mm: number | null
          pu_color_approved: boolean | null
          type_of_rp: string | null
          film_code: string | null
          backing_type: string | null
          submission_status: string | null
          month_plan: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          pdt_id?: number
          cmp: string
          cm_code: string
          cm_description?: string | null
          color_full?: string | null
          p_code?: string | null
          scale?: string | null
          has_script?: boolean | null
          thickness_mm?: number | null
          pu_color_approved?: boolean | null
          type_of_rp?: string | null
          film_code?: string | null
          backing_type?: string | null
          submission_status?: string | null
          month_plan?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          pdt_id?: number
          cmp?: string
          cm_code?: string
          cm_description?: string | null
          color_full?: string | null
          p_code?: string | null
          scale?: string | null
          has_script?: boolean | null
          thickness_mm?: number | null
          pu_color_approved?: boolean | null
          type_of_rp?: string | null
          film_code?: string | null
          backing_type?: string | null
          submission_status?: string | null
          month_plan?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      pdt_status_log: {
        Row: {
          log_id: number
          pdt_id: number
          log_date: string
          status: string | null
          qty_m: number | null
          comment: string | null
          created_at: string | null
        }
        Insert: {
          log_id?: number
          pdt_id: number
          log_date: string
          status?: string | null
          qty_m?: number | null
          comment?: string | null
          created_at?: string | null
        }
        Update: {
          log_id?: number
          pdt_id?: number
          log_date?: string
          status?: string | null
          qty_m?: number | null
          comment?: string | null
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pdt_status_log_pdt_id_fkey"
            columns: ["pdt_id"]
            referencedRelation: "pdt_following"
            referencedColumns: ["pdt_id"]
          },
        ]
      }
      user_signatures: {
        Row: {
          signature_id: number
          user_id: string
          storage_path: string
          is_active: boolean
          created_at: string | null
        }
        Insert: {
          signature_id?: number
          user_id: string
          storage_path: string
          is_active?: boolean
          created_at?: string | null
        }
        Update: {
          signature_id?: number
          user_id?: string
          storage_path?: string
          is_active?: boolean
          created_at?: string | null
        }
        Relationships: []
      }
      approval_lines: {
        Row: {
          line_id: number
          name: string
          target_type: string | null
          scope: string
          owner_id: string | null
          created_at: string | null
          deleted_at: string | null
        }
        Insert: {
          line_id?: number
          name: string
          target_type?: string | null
          scope?: string
          owner_id?: string | null
          created_at?: string | null
          deleted_at?: string | null
        }
        Update: {
          line_id?: number
          name?: string
          target_type?: string | null
          scope?: string
          owner_id?: string | null
          created_at?: string | null
          deleted_at?: string | null
        }
        Relationships: []
      }
      approval_line_steps: {
        Row: {
          line_id: number
          step_no: number
          step_type: string
          approver_user_id: string
        }
        Insert: {
          line_id: number
          step_no: number
          step_type: string
          approver_user_id: string
        }
        Update: {
          line_id?: number
          step_no?: number
          step_type?: string
          approver_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_line_steps_line_id_fkey"
            columns: ["line_id"]
            referencedRelation: "approval_lines"
            referencedColumns: ["line_id"]
          },
        ]
      }
      approval_requests: {
        Row: {
          request_id: number
          target_type: string
          target_id: string
          title: string
          summary: string | null
          amount: number | null
          currency: string | null
          initiator_id: string
          current_step_no: number
          status: string
          metadata: Json | null
          submitted_at: string | null
          finalized_at: string | null
        }
        Insert: {
          request_id?: number
          target_type: string
          target_id: string
          title: string
          summary?: string | null
          amount?: number | null
          currency?: string | null
          initiator_id: string
          current_step_no?: number
          status?: string
          metadata?: Json | null
          submitted_at?: string | null
          finalized_at?: string | null
        }
        Update: {
          request_id?: number
          target_type?: string
          target_id?: string
          title?: string
          summary?: string | null
          amount?: number | null
          currency?: string | null
          initiator_id?: string
          current_step_no?: number
          status?: string
          metadata?: Json | null
          submitted_at?: string | null
          finalized_at?: string | null
        }
        Relationships: []
      }
      approval_steps: {
        Row: {
          step_id: number
          request_id: number
          step_no: number
          step_type: string
          approver_id: string
          delegated_from: string | null
          status: string
          decided_at: string | null
          signature_path: string | null
          comment: string | null
        }
        Insert: {
          step_id?: number
          request_id: number
          step_no: number
          step_type: string
          approver_id: string
          delegated_from?: string | null
          status?: string
          decided_at?: string | null
          signature_path?: string | null
          comment?: string | null
        }
        Update: {
          step_id?: number
          request_id?: number
          step_no?: number
          step_type?: string
          approver_id?: string
          delegated_from?: string | null
          status?: string
          decided_at?: string | null
          signature_path?: string | null
          comment?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "approval_steps_request_id_fkey"
            columns: ["request_id"]
            referencedRelation: "approval_requests"
            referencedColumns: ["request_id"]
          },
        ]
      }
      approval_delegations: {
        Row: {
          delegation_id: number
          delegator_id: string
          delegate_id: string
          start_date: string
          end_date: string
          reason: string | null
          is_active: boolean
          created_at: string | null
        }
        Insert: {
          delegation_id?: number
          delegator_id: string
          delegate_id: string
          start_date: string
          end_date: string
          reason?: string | null
          is_active?: boolean
          created_at?: string | null
        }
        Update: {
          delegation_id?: number
          delegator_id?: string
          delegate_id?: string
          start_date?: string
          end_date?: string
          reason?: string | null
          is_active?: boolean
          created_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      append_po_log: {
        Args: {
          p_detail?: Json
          p_level: string
          p_message: string
          p_po_file_id: string
          p_stage: string
        }
        Returns: undefined
      }
      cleanup_expired_mfa_codes: { Args: never; Returns: undefined }
      generate_invoice_number: { Args: { inv_type: string }; Returns: string }
      generate_stpo_number: { Args: never; Returns: string }
      get_decrypted_gmail_tokens: {
        Args: { p_key: string; p_user_id: string }
        Returns: {
          access_token: string
          expires_at: string
          gmail_email: string
          refresh_token: string
        }[]
      }
      mark_user_gmail_failed: {
        Args: { p_error: string; p_user_id: string }
        Returns: undefined
      }
      mark_user_gmail_synced: {
        Args: {
          p_history_id?: string
          p_last_message_id?: string
          p_user_id: string
        }
        Returns: undefined
      }
      next_pi_number: {
        Args: { p_entity_code: string; p_yymm: string }
        Returns: string
      }
      reap_stuck_po_files: {
        Args: { p_timeout_minutes?: number }
        Returns: number
      }
      save_user_gmail_credentials: {
        Args: {
          p_access_token: string
          p_expires_at: string
          p_gmail_email: string
          p_key: string
          p_refresh_token: string
          p_scopes: string[]
          p_user_id: string
        }
        Returns: undefined
      }
      update_user_gmail_access_token: {
        Args: {
          p_access_token: string
          p_expires_at: string
          p_key: string
          p_user_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
