import "server-only";
import type { TeamMemberInput } from "@/lib/schemas/content";
import { getSupabaseAdmin } from "@/server/supabase/admin";
import type { AdminTeamMember } from "@/types/content";
import { ADMIN_TEAM_COLUMNS, adminTeamRowSchema, toAdminTeamMember } from "./content-mapper";
import { parseRow } from "./row-parsing";
const LIMIT = 100;
const toRow = (input: TeamMemberInput, photoUrl: string | null) => ({
  name: input.name,
  role: input.role,
  skills: input.skills ?? null,
  linkedin_url: input.linkedinUrl ?? null,
  photo_url: photoUrl,
  sort_order: input.sortOrder,
  published: input.published,
});
const mapRow = (data: unknown) => toAdminTeamMember(parseRow(adminTeamRowSchema, data, "team member"));
/** Every team member, published or not, in display order. The table is small, so one bounded read is enough. */
export async function findAllTeamMembers(): Promise<AdminTeamMember[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("team_members")
    .select(ADMIN_TEAM_COLUMNS)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .limit(LIMIT);
  if (error || !data) throw new Error("Could not load the team.", { cause: error });
  return data.map(mapRow);
}
export async function findTeamMemberById(id: string): Promise<AdminTeamMember | null> {
  const { data, error } = await getSupabaseAdmin().from("team_members").select(ADMIN_TEAM_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load the team member.", { cause: error });
  return data ? mapRow(data) : null;
}
export async function insertTeamMember(input: TeamMemberInput, photoUrl: string | null): Promise<AdminTeamMember> {
  const { data, error } = await getSupabaseAdmin().from("team_members").insert(toRow(input, photoUrl)).select(ADMIN_TEAM_COLUMNS).single();
  if (error || !data) throw new Error("Could not add the team member.", { cause: error });
  return mapRow(data);
}
/** Updates every editable column. Returns null when no member has that ID. */
export async function updateTeamMemberRow(id: string, input: TeamMemberInput, photoUrl: string | null): Promise<AdminTeamMember | null> {
  const { data, error } = await getSupabaseAdmin().from("team_members").update(toRow(input, photoUrl)).eq("id", id).select(ADMIN_TEAM_COLUMNS).maybeSingle();
  if (error) throw new Error("Could not update the team member.", { cause: error });
  return data ? mapRow(data) : null;
}
/** Returns false when no member has that ID. */
export async function deleteTeamMemberRow(id: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin().from("team_members").delete().eq("id", id).select("id");
  if (error) throw new Error("Could not delete the team member.", { cause: error });
  return (data?.length ?? 0) > 0;
}
