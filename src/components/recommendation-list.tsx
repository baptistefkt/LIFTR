import { useState } from "react";
import { Stack } from "@/components/stack";
import { Button } from "@/components/button";
import { TextField } from "@/components/text-field";
import { ListGroup, ListRow } from "@/components/list-row";
import { recommendationTitle } from "@/lib/format";
import {
  updateRecommendationStatus,
  type Recommendation,
} from "@/db/repositories";

type Props = {
  items: Recommendation[];
  onChanged: () => Promise<void> | void;
};

export function RecommendationList({ items, onChanged }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function apply(
    id: string,
    status: Recommendation["status"],
    proposedValue?: number,
  ) {
    if (saving) return;
    setSaving(true);
    try {
      await updateRecommendationStatus(id, status, proposedValue);
      setEditingId(null);
      setError(null);
      await onChanged();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack gap="md">
      {items.map((rec) => (
        <Stack key={rec.id} gap="sm">
          <ListGroup>
            <ListRow
              title={recommendationTitle(rec)}
              subtitle={rec.reason}
              last
            />
          </ListGroup>
          {editingId === rec.id ? (
            <Stack gap="xs">
              <TextField
                label="New value"
                keyboardType="decimal-pad"
                value={draft}
                onChangeText={setDraft}
                error={error}
              />
              <Stack horizontal gap="xs">
                <Button
                  style={styles.flex}
                  size="compact"
                  label="Save"
                  loading={saving}
                  onPress={() => {
                    const value = Number(draft);
                    if (draft.trim() === "" || Number.isNaN(value) || value < 0) {
                      setError("Enter a number that is zero or greater.");
                      return;
                    }
                    void apply(rec.id, "edited", value);
                  }}
                />
                <Button
                  style={styles.flex}
                  size="compact"
                  variant="ghost"
                  label="Cancel"
                  onPress={() => {
                    setEditingId(null);
                    setError(null);
                  }}
                />
              </Stack>
            </Stack>
          ) : (
            <Stack horizontal gap="xs">
              <Button
                style={styles.flex}
                size="compact"
                label="Accept"
                disabled={saving}
                onPress={() => {
                  void apply(rec.id, "accepted");
                }}
              />
              <Button
                style={styles.flex}
                size="compact"
                variant="secondary"
                label="Edit"
                disabled={saving}
                onPress={() => {
                  setEditingId(rec.id);
                  setDraft(String(rec.proposed_value));
                  setError(null);
                }}
              />
              <Button
                style={styles.flex}
                size="compact"
                variant="ghost"
                label="Reject"
                disabled={saving}
                onPress={() => {
                  void apply(rec.id, "rejected");
                }}
              />
            </Stack>
          )}
        </Stack>
      ))}
    </Stack>
  );
}

const styles = {
  flex: { flex: 1 },
} as const;
