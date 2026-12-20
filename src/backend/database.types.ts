export type Json =
	| string
	| number
	| boolean
	| null
	| { [key: string]: Json | undefined }
	| Json[];

export type Database = {
	public: {
		Tables: {
			books: {
				Row: {
					archived_at: string | null;
					author: string;
					cover: Json | null;
					created_at: string;
					finished: string | null;
					genre: string;
					id: string;
					isbn: string | null;
					metadata: Json | null;
					notes: string;
					ownership: string;
					priority: string;
					progress: number | null;
					progress_unit: string;
					rating: number | null;
					reading: string;
					series: string;
					started: string | null;
					title: string;
					total_pages: number | null;
					updated_at: string;
					user_id: string;
					version: number;
				};
				ComputedFields: never;
				Insert: {
					archived_at?: string | null;
					author?: string;
					cover?: Json | null;
					created_at?: string;
					finished?: string | null;
					genre?: string;
					id?: string;
					isbn?: string | null;
					metadata?: Json | null;
					notes?: string;
					ownership?: string;
					priority?: string;
					progress?: number | null;
					progress_unit?: string;
					rating?: number | null;
					reading?: string;
					series?: string;
					started?: string | null;
					title: string;
					total_pages?: number | null;
					updated_at?: string;
					user_id?: string;
					version?: number;
				};
				Update: {
					archived_at?: string | null;
					author?: string;
					cover?: Json | null;
					created_at?: string;
					finished?: string | null;
					genre?: string;
					id?: string;
					isbn?: string | null;
					metadata?: Json | null;
					notes?: string;
					ownership?: string;
					priority?: string;
					progress?: number | null;
					progress_unit?: string;
					rating?: number | null;
					reading?: string;
					series?: string;
					started?: string | null;
					title?: string;
					total_pages?: number | null;
					updated_at?: string;
					user_id?: string;
					version?: number;
				};
				Relationships: [];
			};
			metadata_lookup_limits: {
				Row: {
					requests: number;
					user_id: string;
					window_start: string;
				};
				ComputedFields: never;
				Insert: {
					requests: number;
					user_id: string;
					window_start: string;
				};
				Update: {
					requests?: number;
					user_id?: string;
					window_start?: string;
				};
				Relationships: [];
			};
			metadata_provider_requests: {
				Row: {
					id: number;
					provider: string;
					requested_at: string;
				};
				ComputedFields: never;
				Insert: {
					id?: never;
					provider: string;
					requested_at?: string;
				};
				Update: {
					id?: never;
					provider?: string;
					requested_at?: string;
				};
				Relationships: [];
			};
			metadata_provider_state: {
				Row: {
					last_refill: string;
					provider: string;
					tokens: number;
				};
				ComputedFields: never;
				Insert: {
					last_refill: string;
					provider: string;
					tokens: number;
				};
				Update: {
					last_refill?: string;
					provider?: string;
					tokens?: number;
				};
				Relationships: [];
			};
			reading_goals: {
				Row: {
					target: number;
					user_id: string;
					year: number;
				};
				ComputedFields: never;
				Insert: {
					target: number;
					user_id?: string;
					year: number;
				};
				Update: {
					target?: number;
					user_id?: string;
					year?: number;
				};
				Relationships: [];
			};
			series_wishes: {
				Row: {
					id: string;
					priority: string;
					title: string;
					user_id: string;
				};
				ComputedFields: never;
				Insert: {
					id?: string;
					priority?: string;
					title: string;
					user_id?: string;
				};
				Update: {
					id?: string;
					priority?: string;
					title?: string;
					user_id?: string;
				};
				Relationships: [];
			};
		};
		Views: {
			[_ in never]: never;
		};
		Functions: {
			consume_metadata_lookup: {
				Args: Record<PropertyKey, never>;
				Returns: boolean;
			};
			consume_metadata_provider_budget: {
				Args: { provider_name: string };
				Returns: boolean;
			};
			import_collection: {
				Args: { owner_id: string; records: Json };
				Returns: number;
			};
			isbn_identity: { Args: { value: string }; Returns: string };
			valid_isbn: { Args: { value: string }; Returns: boolean };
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

type DefaultSchema = DatabaseWithoutInternals[Extract<
	keyof Database,
	"public"
>];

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
			Row: infer R;
		}
		? R
		: never
	: DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
				DefaultSchema["Views"])
		? (DefaultSchema["Tables"] &
				DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
				Row: infer R;
			}
			? R
			: never
		: never;

export type TablesInsert<
	DefaultSchemaTableNameOrOptions extends
		| keyof DefaultSchema["Tables"]
		| { schema: keyof DatabaseWithoutInternals },
	TableName extends DefaultSchemaTableNameOrOptions extends {
		schema: keyof DatabaseWithoutInternals;
	}
		? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
		: never = never,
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
		| keyof DefaultSchema["Tables"]
		| { schema: keyof DatabaseWithoutInternals },
	TableName extends DefaultSchemaTableNameOrOptions extends {
		schema: keyof DatabaseWithoutInternals;
	}
		? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
		: never = never,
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
		| keyof DefaultSchema["Enums"]
		| { schema: keyof DatabaseWithoutInternals },
	EnumName extends DefaultSchemaEnumNameOrOptions extends {
		schema: keyof DatabaseWithoutInternals;
	}
		? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
		: never = never,
> = DefaultSchemaEnumNameOrOptions extends {
	schema: keyof DatabaseWithoutInternals;
}
	? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
	: DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
		? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
		: never;

export type CompositeTypes<
	PublicCompositeTypeNameOrOptions extends
		| keyof DefaultSchema["CompositeTypes"]
		| { schema: keyof DatabaseWithoutInternals },
	CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
		schema: keyof DatabaseWithoutInternals;
	}
		? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
		: never = never,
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
