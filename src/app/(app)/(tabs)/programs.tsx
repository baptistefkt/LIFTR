import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { ListGroup, ListRow } from "@/components/list-row";
import { NameSheet } from "@/components/name-sheet";
import { EmptyState } from "@/components/empty-state";
import { IconButton } from "@/components/icon-button";
import { SkeletonRows } from "@/components/skeleton";
import { FadeIn } from "@/components/fade-in";
import { icons } from "@/components/icon";
import {
  createProgram,
  listProgramSummaries,
  type ProgramSummary,
} from "@/db/repositories";

export default function ProgramsScreen() {
  const [programs, setPrograms] = useState<ProgramSummary[]>([]);
  const [creating, setCreating] = useState(false);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    setPrograms(await listProgramSummaries());
    setReady(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return (
    <>
      <Screen safeTop>
        <ScreenHeader
          title="Programs"
          right={
            <IconButton
              icon={icons.plus}
              label="New program"
              variant="accent"
              onPress={() => setCreating(true)}
            />
          }
        />
        {!ready ? (
          <SkeletonRows count={3} />
        ) : programs.length === 0 ? (
          <EmptyState
            icon={icons.program}
            title="No programs yet"
            body="A program groups the sessions you repeat, like Push, Pull and Legs."
            actionLabel="Create a program"
            onAction={() => setCreating(true)}
          />
        ) : (
          <FadeIn>
            <ListGroup>
              {programs.map((program, index) => (
                <ListRow
                  key={program.id}
                  title={program.name}
                  subtitle={sessionCountLabel(program.session_count)}
                  icon={icons.program}
                  onPress={() => router.push(`/(app)/program/${program.id}`)}
                  last={index === programs.length - 1}
                />
              ))}
            </ListGroup>
          </FadeIn>
        )}
      </Screen>

      <NameSheet
        visible={creating}
        title="New program"
        label="Program name"
        placeholder="Push Pull Legs"
        submitLabel="Create program"
        onCancel={() => setCreating(false)}
        onSubmit={async (name) => {
          const id = await createProgram(name);
          setCreating(false);
          await reload();
          router.push(`/(app)/program/${id}`);
        }}
      />
    </>
  );
}

function sessionCountLabel(count: number) {
  if (count === 0) return "No sessions yet";
  return `${count} session${count === 1 ? "" : "s"}`;
}
