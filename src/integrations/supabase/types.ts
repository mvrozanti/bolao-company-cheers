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
      audit_logs: {
        Row: {
          action: string
          company_id: string | null
          created_at: string
          details: Json | null
          id: string
          user_id: string | null
        }
        Insert: {
          action: string
          company_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          user_id?: string | null
        }
        Update: {
          action?: string
          company_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          created_at: string
          id: string
          logo_url: string | null
          name: string
          primary_color: string | null
          secondary_color: string | null
          slug: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          primary_color?: string | null
          secondary_color?: string | null
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          primary_color?: string | null
          secondary_color?: string | null
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      company_branding: {
        Row: {
          banner_url: string | null
          company_id: string
          id: string
          theme_mode: string | null
          updated_at: string
          welcome_message: string | null
        }
        Insert: {
          banner_url?: string | null
          company_id: string
          id?: string
          theme_mode?: string | null
          updated_at?: string
          welcome_message?: string | null
        }
        Update: {
          banner_url?: string | null
          company_id?: string
          id?: string
          theme_mode?: string | null
          updated_at?: string
          welcome_message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_branding_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_users: {
        Row: {
          avatar_url: string | null
          company_id: string
          created_at: string
          email: string
          id: string
          initial_password: string | null
          name: string
          role: Database["public"]["Enums"]["app_role"]
          status: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          company_id: string
          created_at?: string
          email: string
          id?: string
          initial_password?: string | null
          name: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          company_id?: string
          created_at?: string
          email?: string
          id?: string
          initial_password?: string | null
          name?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_users_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_reactions: {
        Row: {
          created_at: string
          id: string
          prediction_id: string
          reaction_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          prediction_id: string
          reaction_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          prediction_id?: string
          reaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_reactions_prediction_id_fkey"
            columns: ["prediction_id"]
            isOneToOne: false
            referencedRelation: "predictions"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          admin_updated_at: string | null
          away_score: number | null
          away_team: string
          bracket_position: number | null
          city: string | null
          created_at: string
          home_score: number | null
          home_team: string
          id: string
          match_datetime: string
          next_match_id: string | null
          round_id: string | null
          stadium: string | null
          status: string
          tournament_id: string
        }
        Insert: {
          admin_updated_at?: string | null
          away_score?: number | null
          away_team: string
          bracket_position?: number | null
          city?: string | null
          created_at?: string
          home_score?: number | null
          home_team: string
          id?: string
          match_datetime: string
          next_match_id?: string | null
          round_id?: string | null
          stadium?: string | null
          status?: string
          tournament_id: string
        }
        Update: {
          admin_updated_at?: string | null
          away_score?: number | null
          away_team?: string
          bracket_position?: number | null
          city?: string | null
          created_at?: string
          home_score?: number | null
          home_team?: string
          id?: string
          match_datetime?: string
          next_match_id?: string | null
          round_id?: string | null
          stadium?: string | null
          status?: string
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_next_match_id_fkey"
            columns: ["next_match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      participants: {
        Row: {
          active: boolean
          avatar_url: string | null
          company_id: string
          created_at: string
          department: string | null
          email: string
          id: string
          initial_password: string | null
          name: string
          user_id: string | null
        }
        Insert: {
          active?: boolean
          avatar_url?: string | null
          company_id: string
          created_at?: string
          department?: string | null
          email: string
          id?: string
          initial_password?: string | null
          name: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          avatar_url?: string | null
          company_id?: string
          created_at?: string
          department?: string | null
          email?: string
          id?: string
          initial_password?: string | null
          name?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "participants_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      prediction_points_history: {
        Row: {
          company_id: string
          created_at: string
          id: string
          match_id: string
          new_points: number | null
          old_points: number | null
          participant_id: string
          prediction_id: string
          reason: string
          triggered_by: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          match_id: string
          new_points?: number | null
          old_points?: number | null
          participant_id: string
          prediction_id: string
          reason?: string
          triggered_by?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          match_id?: string
          new_points?: number | null
          old_points?: number | null
          participant_id?: string
          prediction_id?: string
          reason?: string
          triggered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prediction_points_history_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_points_history_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_points_history_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_points_history_prediction_id_fkey"
            columns: ["prediction_id"]
            isOneToOne: false
            referencedRelation: "predictions"
            referencedColumns: ["id"]
          },
        ]
      }
      predictions: {
        Row: {
          comment: string | null
          company_id: string
          id: string
          locked_at: string | null
          match_id: string
          participant_id: string
          points_earned: number | null
          predicted_away_score: number
          predicted_home_score: number
          predicted_total_goals: number | null
          predicted_winner: string | null
          submitted_at: string
        }
        Insert: {
          comment?: string | null
          company_id: string
          id?: string
          locked_at?: string | null
          match_id: string
          participant_id: string
          points_earned?: number | null
          predicted_away_score: number
          predicted_home_score: number
          predicted_total_goals?: number | null
          predicted_winner?: string | null
          submitted_at?: string
        }
        Update: {
          comment?: string | null
          company_id?: string
          id?: string
          locked_at?: string | null
          match_id?: string
          participant_id?: string
          points_earned?: number | null
          predicted_away_score?: number
          predicted_home_score?: number
          predicted_total_goals?: number | null
          predicted_winner?: string | null
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "predictions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predictions_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predictions_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id"]
          },
        ]
      }
      ranking_snapshot_items: {
        Row: {
          exact_scores: number
          id: string
          participant_id: string
          position: number
          snapshot_id: string
          total_points: number
        }
        Insert: {
          exact_scores?: number
          id?: string
          participant_id: string
          position: number
          snapshot_id: string
          total_points?: number
        }
        Update: {
          exact_scores?: number
          id?: string
          participant_id?: string
          position?: number
          snapshot_id?: string
          total_points?: number
        }
        Relationships: [
          {
            foreignKeyName: "ranking_snapshot_items_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranking_snapshot_items_snapshot_id_fkey"
            columns: ["snapshot_id"]
            isOneToOne: false
            referencedRelation: "ranking_snapshots"
            referencedColumns: ["id"]
          },
        ]
      }
      ranking_snapshots: {
        Row: {
          company_id: string
          created_at: string
          id: string
          participant_count: number
          round_id: string | null
          snapshot_type: string
          triggered_by: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          participant_count?: number
          round_id?: string | null
          snapshot_type?: string
          triggered_by?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          participant_count?: number
          round_id?: string | null
          snapshot_type?: string
          triggered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ranking_snapshots_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranking_snapshots_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      rankings_cache: {
        Row: {
          company_id: string
          exact_scores: number
          id: string
          participant_id: string
          position: number
          previous_position: number | null
          round_id: string | null
          total_points: number
          updated_at: string
        }
        Insert: {
          company_id: string
          exact_scores?: number
          id?: string
          participant_id: string
          position?: number
          previous_position?: number | null
          round_id?: string | null
          total_points?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          exact_scores?: number
          id?: string
          participant_id?: string
          position?: number
          previous_position?: number | null
          round_id?: string | null
          total_points?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rankings_cache_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rankings_cache_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rankings_cache_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      rounds: {
        Row: {
          ends_at: string | null
          id: string
          name: string
          order_index: number
          phase: string
          starts_at: string | null
          tournament_id: string
        }
        Insert: {
          ends_at?: string | null
          id?: string
          name: string
          order_index?: number
          phase: string
          starts_at?: string | null
          tournament_id: string
        }
        Update: {
          ends_at?: string | null
          id?: string
          name?: string
          order_index?: number
          phase?: string
          starts_at?: string | null
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rounds_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      scoring_rules: {
        Row: {
          company_id: string
          draw_points: number
          exact_score_points: number
          id: string
          tiebreaker_rule: string | null
          total_goals_points: number
          updated_at: string
          winner_points: number
        }
        Insert: {
          company_id: string
          draw_points?: number
          exact_score_points?: number
          id?: string
          tiebreaker_rule?: string | null
          total_goals_points?: number
          updated_at?: string
          winner_points?: number
        }
        Update: {
          company_id?: string
          draw_points?: number
          exact_score_points?: number
          id?: string
          tiebreaker_rule?: string | null
          total_goals_points?: number
          updated_at?: string
          winner_points?: number
        }
        Relationships: [
          {
            foreignKeyName: "scoring_rules_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          created_at: string
          id: string
          name: string
          status: string
          year: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          status?: string
          year: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          status?: string
          year?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      create_ranking_snapshot: {
        Args: {
          _company_id: string
          _round_id?: string
          _snapshot_type?: string
          _triggered_by?: string
        }
        Returns: string
      }
      get_company_feed: {
        Args: { _limit?: number; _offset?: number }
        Returns: {
          away_team: string
          comment: string
          home_team: string
          id: string
          is_own: boolean
          match_datetime: string
          match_id: string
          match_status: string
          participant_avatar_url: string
          participant_id: string
          participant_name: string
          predicted_away_score: number
          predicted_home_score: number
          score_visible: boolean
          submitted_at: string
        }[]
      }
      get_prediction_company_id: {
        Args: { _prediction_id: string }
        Returns: string
      }
      get_user_company_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      recalculate_rankings: {
        Args: { _company_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin_global" | "admin_company" | "member"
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
      app_role: ["admin_global", "admin_company", "member"],
    },
  },
} as const
