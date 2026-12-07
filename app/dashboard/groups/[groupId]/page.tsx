import { GroupView } from "@/components/groups/group-view";
import { getGroupDetail } from "@/lib/data/group";

const VIEWS = ["board", "list", "team"] as const;

export default async function GroupPage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ member?: string; view?: string }>;
}) {
  const { groupId } = await params;
  const { member, view } = await searchParams;
  const { group, members, tasks, currentUserId, showCompleted } = await getGroupDetail(groupId);

  return (
    <GroupView
      key={group.id} 
      group={group}
      members={members}
      initialTasks={tasks}
      currentUserId={currentUserId}
      showCompleted={showCompleted}
      nowIso={new Date().toISOString()}
      
      memberFilterId={member ?? null}
      initialView={VIEWS.find((v) => v === view)}
    />
  );
}