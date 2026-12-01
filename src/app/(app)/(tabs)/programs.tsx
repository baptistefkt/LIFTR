import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { ListGroup, ListRow } from "@/components/list-row";
import { NameForm } from "@/components/name-form";
import { createProgram, listPrograms, type Program } from "@/db/repositories";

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
    <Screen>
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
          <Text variant="bodySecondary">Loading…</Text>
        ) : programs.length === 0 ? (
          <Text variant="bodySecondary">
            No programs yet. Create one, then add the sessions you repeat.
          </Text>
        ) : (
          <ListGroup>
            {programs.map((program, index) => (
              <ListRow
                key={program.id}
                title={program.name}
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
