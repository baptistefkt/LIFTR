import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Button } from "@/components/button";
import { ListGroup, ListRow } from "@/components/list-row";
import { NameForm } from "@/components/name-form";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { Icon, icons } from "@/components/icon";
import { createProgram, listPrograms, type Program } from "@/db/repositories";
import { colors } from "@/theme";

export default function ProgramsScreen() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [creating, setCreating] = useState(false);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    setPrograms(await listPrograms());
    setReady(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return (
    <Screen safeTop>
      <Stack gap="md">
        {creating ? (
          <NameForm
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
        ) : (
          <Button label="New program" onPress={() => setCreating(true)} />
        )}
        {!ready ? (
          <SkeletonRows count={3} />
        ) : programs.length === 0 ? (
          <EmptyState
            icon={icons.program}
            title="No programs yet"
            body="Create one, then add the sessions you repeat."
            actionLabel={creating ? undefined : "Create program"}
            onAction={creating ? undefined : () => setCreating(true)}
          />
        ) : (
          <ListGroup>
            {programs.map((program, index) => (
              <ListRow
                key={program.id}
                title={program.name}
                leading={
                  <Icon name={icons.program} size={18} color={colors.primary} />
                }
                onPress={() => router.push(`/(app)/program/${program.id}`)}
                last={index === programs.length - 1}
              />
            ))}
          </ListGroup>
        )}
      </Stack>
    </Screen>
  );
}
