
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "ai_calls": {
                  Row: {
                    "calls": number,"hour": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "calls"?: number,"hour": string,"user_id": string
                  }
                  Update: {
                    "calls"?: number,"hour"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"chat_cheers": {
                  Row: {
                    "message_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "message_id": string,"user_id": string
                  }
                  Update: {
                    "message_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chat_cheers_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "chat_messages"
      referencedColumns: ["id"]
    }
                  ]
                },"chat_messages": {
                  Row: {
                    "author_label": string,"author_name": string,"body": string,"cheers": number,"class_id": string | null,"created_at": string,"hidden_at": string | null,"id": string,"kind": Database["public"]['Enums']["message_kind"],"room_id": string,"school_id": string,"staff_id": string | null,"student_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_label": string,"author_name": string,"body": string,"cheers"?: number,"class_id"?: string | null,"created_at"?: string,"hidden_at"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["message_kind"],"room_id"?: never,"school_id": string,"staff_id"?: string | null,"student_id"?: string | null
                  }
                  Update: {
                    "author_label"?: string,"author_name"?: string,"body"?: string,"cheers"?: number,"class_id"?: string | null,"created_at"?: string,"hidden_at"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["message_kind"],"room_id"?: never,"school_id"?: string,"staff_id"?: string | null,"student_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "chat_messages_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chat_messages_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chat_messages_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "chat_messages_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "student_totals"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "chat_messages_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                },"chat_reports": {
                  Row: {
                    "created_at": string,"message_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"message_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"message_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chat_reports_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "chat_messages"
      referencedColumns: ["id"]
    }
                  ]
                },"classes": {
                  Row: {
                    "created_at": string,"grade": number,"id": string,"join_code": string,"school_id": string,"section": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"grade": number,"id"?: string,"join_code"?: string,"school_id": string,"section"?: string
                  }
                  Update: {
                    "created_at"?: string,"grade"?: number,"id"?: string,"join_code"?: string,"school_id"?: string,"section"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "classes_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"game_sessions": {
                  Row: {
                    "accuracy": number,"avg_response_ms": number | null,"best_streak": number,"finished_at": string,"game_id": string,"id": string,"level": number,"metrics": Json | null,"next_level": number,"path": Json | null,"score": number,"skill": Database["public"]['Enums']["skill"],"started_at": string,"student_id": string,"summary": string,"xp": number
                  }
                  ComputedFields: never
                  Insert: {
                    "accuracy": number,"avg_response_ms"?: number | null,"best_streak"?: number,"finished_at"?: string,"game_id": string,"id": string,"level": number,"metrics"?: Json | null,"next_level": number,"path"?: Json | null,"score": number,"skill": Database["public"]['Enums']["skill"],"started_at": string,"student_id": string,"summary"?: string,"xp": number
                  }
                  Update: {
                    "accuracy"?: number,"avg_response_ms"?: number | null,"best_streak"?: number,"finished_at"?: string,"game_id"?: string,"id"?: string,"level"?: number,"metrics"?: Json | null,"next_level"?: number,"path"?: Json | null,"score"?: number,"skill"?: Database["public"]['Enums']["skill"],"started_at"?: string,"student_id"?: string,"summary"?: string,"xp"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_sessions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "student_totals"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "game_sessions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                },"game_trials": {
                  Row: {
                    "answer": string,"correct": boolean,"detail": NonNullable<Json>,"expected": string,"position": number,"prompt": string,"response_ms": number | null,"session_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": string,"correct": boolean,"detail"?: NonNullable<Json>,"expected": string,"position": number,"prompt": string,"response_ms"?: number | null,"session_id": string
                  }
                  Update: {
                    "answer"?: string,"correct"?: boolean,"detail"?: NonNullable<Json>,"expected"?: string,"position"?: number,"prompt"?: string,"response_ms"?: number | null,"session_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_trials_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "game_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"schools": {
                  Row: {
                    "created_at": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"seats": {
                  Row: {
                    "student_id": string,"taken_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "student_id": string,"taken_at"?: string,"user_id": string
                  }
                  Update: {
                    "student_id"?: string,"taken_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "seats_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "student_totals"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "seats_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                },"staff": {
                  Row: {
                    "created_at": string,"display_name": string,"role": Database["public"]['Enums']["staff_role"],"school_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string,"role"?: Database["public"]['Enums']["staff_role"],"school_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"role"?: Database["public"]['Enums']["staff_role"],"school_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"student_logins": {
                  Row: {
                    "created_at": string,"student_id": string,"user_id": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"student_id": string,"user_id": string,"username": string
                  }
                  Update: {
                    "created_at"?: string,"student_id"?: string,"user_id"?: string,"username"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "student_logins_student_id_fkey"
      columns: ["student_id"]
isOneToOne: true
      referencedRelation: "student_totals"
      referencedColumns: ["student_id"]
    },{
      foreignKeyName: "student_logins_student_id_fkey"
      columns: ["student_id"]
isOneToOne: true
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                },"students": {
                  Row: {
                    "chat_paused": boolean,"class_id": string,"created_at": string,"display_name": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chat_paused"?: boolean,"class_id": string,"created_at"?: string,"display_name": string,"id"?: string
                  }
                  Update: {
                    "chat_paused"?: boolean,"class_id"?: string,"created_at"?: string,"display_name"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "students_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "student_totals": {
                  Row: {
                    "class_id": string,"last_played_at": string | null,"sessions": number | null,"student_id": string,"xp": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "students_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "cheer_message":
{ Args: { "cheering": boolean,"message": string }; Returns: undefined
                           },
"claim_ai_call":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"create_school":
{ Args: { "school_name": string }; Returns: string
                           },
"current_seat":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"moderate_message":
{ Args: { "hide": boolean,"message": string }; Returns: undefined
                           },
"my_chat":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"open_class":
{ Args: { "code": string }; Returns: Json
                           },
"post_message":
{ Args: { "announce"?: boolean,"body": string,"room": string }; Returns: undefined
                           },
"record_session":
{ Args: { "session": Json,"trials": Json }; Returns: undefined
                           },
"report_message":
{ Args: { "message": string }; Returns: undefined
                           },
"set_student_login":
{ Args: { "password": string,"student": string }; Returns: string
                           },
"take_seat":
{ Args: { "code": string,"student": string }; Returns: undefined
                           }
          }
          Enums: {
            "message_kind": "message"|"announcement"|"activity","skill": "memory"|"logic"|"focus"|"spatial"|"verbal","staff_role": "owner"|"teacher"|"counsellor"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "message_kind": ["message", "announcement", "activity"],"skill": ["memory", "logic", "focus", "spatial", "verbal"],"staff_role": ["owner", "teacher", "counsellor"]
          }
        }
} as const
