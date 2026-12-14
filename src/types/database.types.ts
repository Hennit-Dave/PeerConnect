export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      availability_slots: {
        Row: {
          end_utc: string;
          id: string;
          is_booked: boolean;
          start_utc: string;
          tutor_id: string;
        };
        ComputedFields: never;
        Insert: {
          end_utc: string;
          id?: string;
          is_booked?: boolean;
          start_utc: string;
          tutor_id: string;
        };
        Update: {
          end_utc?: string;
          id?: string;
          is_booked?: boolean;
          start_utc?: string;
          tutor_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'availability_slots_tutor_id_fkey';
            columns: ['tutor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      availability_templates: {
        Row: {
          day_of_week: number;
          id: string;
          local_end_time: string;
          local_start_time: string;
          timezone: string;
          tutor_id: string;
        };
        ComputedFields: never;
        Insert: {
          day_of_week: number;
          id?: string;
          local_end_time: string;
          local_start_time: string;
          timezone: string;
          tutor_id: string;
        };
        Update: {
          day_of_week?: number;
          id?: string;
          local_end_time?: string;
          local_start_time?: string;
          timezone?: string;
          tutor_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'availability_templates_tutor_id_fkey';
            columns: ['tutor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      blocks: {
        Row: {
          blocked_id: string;
          blocker_id: string;
          created_at: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_id: string;
          blocker_id: string;
          created_at?: string;
          id?: string;
        };
        Update: {
          blocked_id?: string;
          blocker_id?: string;
          created_at?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'blocks_blocked_id_fkey';
            columns: ['blocked_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'blocks_blocker_id_fkey';
            columns: ['blocker_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      bookings: {
        Row: {
          created_at: string;
          daily_room_url: string | null;
          id: string;
          request_id: string;
          requester_id: string;
          reschedule_count: number;
          scheduled_end_utc: string | null;
          scheduled_start_utc: string | null;
          status: Database['public']['Enums']['booking_status'];
          tutor_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          daily_room_url?: string | null;
          id?: string;
          request_id: string;
          requester_id: string;
          reschedule_count?: number;
          scheduled_end_utc?: string | null;
          scheduled_start_utc?: string | null;
          status?: Database['public']['Enums']['booking_status'];
          tutor_id: string;
        };
        Update: {
          created_at?: string;
          daily_room_url?: string | null;
          id?: string;
          request_id?: string;
          requester_id?: string;
          reschedule_count?: number;
          scheduled_end_utc?: string | null;
          scheduled_start_utc?: string | null;
          status?: Database['public']['Enums']['booking_status'];
          tutor_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'bookings_request_id_fkey';
            columns: ['request_id'];
            isOneToOne: true;
            referencedRelation: 'requests';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'bookings_requester_id_fkey';
            columns: ['requester_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'bookings_tutor_id_fkey';
            columns: ['tutor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      messages: {
        Row: {
          booking_id: string;
          content: string;
          created_at: string;
          id: string;
          read_at: string | null;
          sender_id: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          content: string;
          created_at?: string;
          id?: string;
          read_at?: string | null;
          sender_id?: string;
        };
        Update: {
          booking_id?: string;
          content?: string;
          created_at?: string;
          id?: string;
          read_at?: string | null;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'messages_booking_id_fkey';
            columns: ['booking_id'];
            isOneToOne: false;
            referencedRelation: 'bookings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'messages_sender_id_fkey';
            columns: ['sender_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          payload: NonNullable<Json>;
          read_at: string | null;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          payload?: NonNullable<Json>;
          read_at?: string | null;
          type: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          payload?: NonNullable<Json>;
          read_at?: string | null;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          age_eligibility_confirmed: boolean;
          avg_rating: number | null;
          bio: string | null;
          full_name: string | null;
          id: string;
          is_suspended: boolean;
          policy_accepted_at: string | null;
          rating_count: number;
          school_name: string | null;
          timezone: string | null;
        };
        ComputedFields: never;
        Insert: {
          age_eligibility_confirmed?: boolean;
          avg_rating?: number | null;
          bio?: string | null;
          full_name?: string | null;
          id: string;
          is_suspended?: boolean;
          policy_accepted_at?: string | null;
          rating_count?: number;
          school_name?: string | null;
          timezone?: string | null;
        };
        Update: {
          age_eligibility_confirmed?: boolean;
          avg_rating?: number | null;
          bio?: string | null;
          full_name?: string | null;
          id?: string;
          is_suspended?: boolean;
          policy_accepted_at?: string | null;
          rating_count?: number;
          school_name?: string | null;
          timezone?: string | null;
        };
        Relationships: [];
      };
      ratings: {
        Row: {
          booking_id: string;
          comment: string | null;
          created_at: string;
          id: string;
          ratee_id: string;
          rater_id: string;
          stars: number;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          comment?: string | null;
          created_at?: string;
          id?: string;
          ratee_id: string;
          rater_id?: string;
          stars: number;
        };
        Update: {
          booking_id?: string;
          comment?: string | null;
          created_at?: string;
          id?: string;
          ratee_id?: string;
          rater_id?: string;
          stars?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'ratings_booking_id_fkey';
            columns: ['booking_id'];
            isOneToOne: false;
            referencedRelation: 'bookings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'ratings_ratee_id_fkey';
            columns: ['ratee_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'ratings_rater_id_fkey';
            columns: ['rater_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      reports: {
        Row: {
          booking_id: string | null;
          created_at: string;
          id: string;
          reason: string;
          reported_user_id: string;
          reporter_id: string;
          status: Database['public']['Enums']['report_status'];
        };
        ComputedFields: never;
        Insert: {
          booking_id?: string | null;
          created_at?: string;
          id?: string;
          reason: string;
          reported_user_id: string;
          reporter_id?: string;
          status?: Database['public']['Enums']['report_status'];
        };
        Update: {
          booking_id?: string | null;
          created_at?: string;
          id?: string;
          reason?: string;
          reported_user_id?: string;
          reporter_id?: string;
          status?: Database['public']['Enums']['report_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'reports_booking_id_fkey';
            columns: ['booking_id'];
            isOneToOne: false;
            referencedRelation: 'bookings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_reported_user_id_fkey';
            columns: ['reported_user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_reporter_id_fkey';
            columns: ['reporter_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      request_subjects: {
        Row: {
          request_id: string;
          subject_id: string;
        };
        ComputedFields: never;
        Insert: {
          request_id: string;
          subject_id: string;
        };
        Update: {
          request_id?: string;
          subject_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'request_subjects_request_id_fkey';
            columns: ['request_id'];
            isOneToOne: false;
            referencedRelation: 'requests';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'request_subjects_subject_id_fkey';
            columns: ['subject_id'];
            isOneToOne: false;
            referencedRelation: 'subjects';
            referencedColumns: ['id'];
          },
        ];
      };
      requests: {
        Row: {
          created_at: string;
          description: string;
          expires_at: string;
          id: string;
          preferred_times: NonNullable<Json>;
          requester_id: string;
          status: Database['public']['Enums']['request_status'];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description: string;
          expires_at?: string;
          id?: string;
          preferred_times?: NonNullable<Json>;
          requester_id: string;
          status?: Database['public']['Enums']['request_status'];
        };
        Update: {
          created_at?: string;
          description?: string;
          expires_at?: string;
          id?: string;
          preferred_times?: NonNullable<Json>;
          requester_id?: string;
          status?: Database['public']['Enums']['request_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'requests_requester_id_fkey';
            columns: ['requester_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      subjects: {
        Row: {
          id: string;
          name: string;
          normalized_name: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          name: string;
          normalized_name: string;
        };
        Update: {
          id?: string;
          name?: string;
          normalized_name?: string;
        };
        Relationships: [];
      };
      user_subjects: {
        Row: {
          id: string;
          role: Database['public']['Enums']['user_subject_role'];
          subject_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          role: Database['public']['Enums']['user_subject_role'];
          subject_id: string;
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database['public']['Enums']['user_subject_role'];
          subject_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_subjects_subject_id_fkey';
            columns: ['subject_id'];
            isOneToOne: false;
            referencedRelation: 'subjects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'user_subjects_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      book_slot: { Args: { booking_id: string; slot_id: string }; Returns: undefined };
      cancel_booking: { Args: { booking_id: string }; Returns: undefined };
      claim_request: { Args: { request_id: string; tutor_id: string }; Returns: string };
      complete_booking: { Args: { booking_id: string }; Returns: undefined };
      create_request: {
        Args: { description: string; preferred_times: Json; subject_ids: string[] };
        Returns: string;
      };
      expire_open_requests: { Args: Record<PropertyKey, never>; Returns: number };
      get_booking_zones: {
        Args: { p_booking_id: string };
        Returns: {
          timezone: string;
          user_id: string;
        }[];
      };
      get_call_access: {
        Args: { p_booking_id: string };
        Returns: {
          ends_at: string;
          opens_at: string;
          room_url: string;
          starts_at: string;
          state: string;
        }[];
      };
      get_own_eligibility: {
        Args: Record<PropertyKey, never>;
        Returns: {
          age_eligibility_confirmed: boolean;
          policy_accepted_at: string;
        }[];
      };
      is_reschedule_window_open: { Args: { p_booking_id: string }; Returns: boolean };
      materialize_availability_slots: { Args: Record<PropertyKey, never>; Returns: number };
      reschedule_booking: { Args: { booking_id: string; new_slot_id: string }; Returns: undefined };
      save_availability: { Args: { p_ranges: Json; p_timezone: string }; Returns: number };
      sweep_no_shows: { Args: Record<PropertyKey, never>; Returns: number };
    };
    Enums: {
      booking_status: 'confirmed' | 'completed' | 'cancelled' | 'no_show';
      report_status: 'open' | 'reviewed' | 'actioned';
      request_status: 'open' | 'claimed' | 'expired' | 'cancelled';
      user_subject_role: 'tutor' | 'seeking';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      booking_status: ['confirmed', 'completed', 'cancelled', 'no_show'],
      report_status: ['open', 'reviewed', 'actioned'],
      request_status: ['open', 'claimed', 'expired', 'cancelled'],
      user_subject_role: ['tutor', 'seeking'],
    },
  },
} as const;
