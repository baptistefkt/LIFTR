import { useCallback, useMemo, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { ProgramSheet } from "@/components/program-sheet";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { FadeIn } from "@/components/fade-in";
import { Button } from "@/components/button";
import { Stack } from "@/components/stack";
import { SectionHeader } from "@/components/section-header";
import { ProgramCard } from "@/components/program-card";
import { icons } from "@/components/icon";
import {
  createProgram,
  listProgramSummaries,
  type ProgramSummary,
} from "@/db/repositories";
import { useT } from "@/providers/i18n-provider";
import { sectionGap } from "@/theme";

export default function ProgramsScreen() {
  const t = useT();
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
            label={t("programs.new")}
            icon={icons.plus}
            onPress={() => setCreating(true)}
          />
        }
      >
        <ScreenHeader title={t("programs.title")} />
        {!ready ? (
          <SkeletonRows count={3} />
        ) : programs.length === 0 ? (
          <EmptyState
            icon={icons.program}
            title={t("programs.emptyTitle")}
            body={t("programs.emptyBody")}
          />
        ) : (
          <FadeIn>
            <Stack style={{ gap: sectionGap }}>
              {active.length > 0 ? (
                <Stack gap="sm">
                  {archived.length > 0 ? (
                    <SectionHeader title={t("programs.active")} />
                  ) : null}
                  {active.map((program) => (
                    <ProgramCard
                      key={program.id}
                      name={program.name}
                      exerciseCount={program.exercise_count}
                      sessionNames={program.session_names}
                      scheduleMode={program.schedule_mode}
                      weekdays={program.weekdays}
                      lastCompletedAt={program.last_completed_at}
                      active
                      onPress={() =>
                        router.push(`/(app)/program/${program.id}`)
                      }
                    />
                  ))}
                </Stack>
              ) : null}

              {archived.length > 0 ? (
                <Stack gap="sm">
                  <SectionHeader title={t("programs.inactive")} />
                  {archived.map((program) => (
                    <ProgramCard
                      key={program.id}
                      name={program.name}
                      exerciseCount={program.exercise_count}
                      sessionNames={program.session_names}
                      scheduleMode={program.schedule_mode}
                      weekdays={program.weekdays}
                      lastCompletedAt={program.last_completed_at}
                      active={false}
                      onPress={() =>
                        router.push(`/(app)/program/${program.id}`)
                      }
                    />
                  ))}
                </Stack>
              ) : null}
            </Stack>
          </FadeIn>
        )}
      </Screen>

      <ProgramSheet
        visible={creating}
        title={t("programs.new")}
        submitLabel={t("programs.create")}
        onCancel={() => setCreating(false)}
        onSubmit={async ({ name, scheduleMode }) => {
          const id = await createProgram(name, scheduleMode);
          setCreating(false);
          await reload();
          router.push(`/(app)/program/${id}`);
        }}
      />
    </>
  );
}
