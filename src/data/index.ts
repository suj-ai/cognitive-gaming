import { sampleChatStore, sampleStaffStore, sampleStudentStore } from "@/data/sample";
import { supabaseChatStore, supabaseStaffStore, supabaseStudentStore } from "@/data/supabase";
import type { ChatStore, StaffStore, StudentStore } from "@/data/types";
import { supabaseEnv } from "@/lib/supabase/env";

/** True when no Supabase project is connected and data stays in this browser. */
export const isSampleSchool = supabaseEnv === null;

export const studentStore: StudentStore = isSampleSchool ? sampleStudentStore : supabaseStudentStore;
export const staffStore: StaffStore = isSampleSchool ? sampleStaffStore : supabaseStaffStore;
export const chatStore: ChatStore = isSampleSchool ? sampleChatStore : supabaseChatStore;

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Try again.";

export { StoreError, type Seated, type StaffClass, type StaffSchool, type StaffStudent } from "@/data/types";
