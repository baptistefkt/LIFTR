import { useCallback, useMemo, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { ListGroup, ListRow } from "@/components/list-row";
import { NameSheet } from "@/components/name-sheet";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { FadeIn } from "@/components/fade-in";
import { Button } from "@/components/button";
import { Stack } from "@/components/stack";
import { SectionHeader } from "@/components/section-header";
import { Pill } from "@/components/pill";
import { icons } from "@/components/icon";
import {
  createProgram,
  listProgramSummaries,
  type ProgramSummary,
} from "@/db/repositories";
import { sectionGap } from "@/theme";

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

  const { active, archived } = useMemo(() => {
    const activeRows: ProgramSummary[] = [];
    const archivedRows: ProgramSummary[] = [];
    for (const program of programs) {
      if (program.status === "archived") archivedRows.push(program);
      else activeRows.push(program);
    }
    return { active: activeRows, archived: archivedRows };
  }, [programs]);

  return (
    <>
      <Screen
        safeTop
        footer={
          <Button
            size="lg"
            label="New program"
            icon={icons.plus}
            onPress={() => setCreating(true)}
          />
        }
      >
        <ScreenHeader title="Programs" />
        {!ready ? (
          <SkeletonRows count={3} />
        ) : programs.length === 0 ? (
          <EmptyState
            icon={icons.program}
            title="No programs yet"
            body="A program groups the sessions you repeat, like Push, Pull and Legs."
          />
        ) : (
          <FadeIn>
            <Stack style={{ gap: sectionGap }}>
              {active.length > 0 ? (
                <Stack gap="sm">
                  {archived.length > 0 ? (
                    <SectionHeader title="Active" />
                  ) : null}
                  <ListGroup>
                    {active.map((program, index) => (
                      <ListRow
                        key={program.id}
                        title={program.name}
                        subtitle={sessionCountLabel(program.session_count)}
                        icon={icons.program}
                        onPress={() =>
                          router.push(`/(app)/program/${program.id}`)
                        }
                        last={index === active.length - 1}
                      />
                    ))}
                  </ListGroup>
                </Stack>
              ) : null}

              {archived.length > 0 ? (
                <Stack gap="sm">
                  <SectionHeader title="Inactive" />
                  <ListGroup>
                    {archived.map((program, index) => (
                      <ListRow
                        key={program.id}
                        title={program.name}
                        subtitle={sessionCountLabel(program.session_count)}
                        icon={icons.program}
                        iconTone="neutral"
                        right={<Pill label="Off" />}
                        onPress={() =>
                          router.push(`/(app)/program/${program.id}`)
                        }
                        last={index === archived.length - 1}
                      />
                    ))}
                  </ListGroup>
                </Stack>
              ) : null}
            </Stack>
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
