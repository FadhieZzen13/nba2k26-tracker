import { useState } from 'react';
import type { OnboardingInput } from '../../types/store';
import { ATTRIBUTE_DEFS } from '../../data/attributes';
import { NBA_TEAMS } from '../../data/teams';
import { IdentityStep } from './IdentityStep';
import { StartingAttributesStep } from './StartingAttributesStep';
import { ReviewStep } from './ReviewStep';
import { useAppState } from '../../state/useAppState';

function defaultAttributes(): Record<string, number> {
  return Object.fromEntries(ATTRIBUTE_DEFS.map((a) => [a.id, 25]));
}

export interface OnboardingForm {
  name: string;
  age: number;
  position: string;
  heightFeet: number;
  heightInchesPart: number;
  currentTeam: string;
  startingAttributes: Record<string, number>;
}

const POSITIONS = ['PG', 'SG', 'SF', 'PF', 'C'];

export function OnboardingWizard({ onComplete }: { onComplete: () => void }) {
  const { createProfile } = useAppState();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<OnboardingForm>({
    name: '',
    age: 25,
    position: 'PG',
    heightFeet: 6,
    heightInchesPart: 5,
    currentTeam: NBA_TEAMS[0],
    startingAttributes: defaultAttributes(),
  });

  const update = (patch: Partial<OnboardingForm>) => setForm((f) => ({ ...f, ...patch }));
  const setAttr = (id: string, value: number) =>
    setForm((f) => ({ ...f, startingAttributes: { ...f.startingAttributes, [id]: value } }));

  const canContinueIdentity = form.name.trim().length > 0 && form.age >= 16 && form.age <= 60;

  const finish = () => {
    const input: OnboardingInput = {
      name: form.name.trim(),
      age: form.age,
      position: form.position,
      heightFeet: form.heightFeet,
      heightInchesPart: form.heightInchesPart,
      currentTeam: form.currentTeam,
      startingAttributes: form.startingAttributes,
    };
    createProfile(input);
    onComplete();
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">New Save — Onboarding</h1>
        <p className="mt-1 text-sm text-slate-400">
          Step {step + 1} of 3 ·{' '}
          {step === 0 ? 'Identity' : step === 1 ? 'Starting Attributes' : 'Review & Create'}
        </p>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded bg-slate-700">
          <div
            className="h-full bg-sky-400 transition-all"
            style={{ width: `${((step + 1) / 3) * 100}%` }}
          />
        </div>
      </div>

      {step === 0 && (
        <IdentityStep
          form={form}
          positions={POSITIONS}
          update={update}
        />
      )}
      {step === 1 && <StartingAttributesStep attributes={form.startingAttributes} setAttr={setAttr} />}
      {step === 2 && <ReviewStep form={form} />}

      <div className="mt-8 flex justify-between">
        <button
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="rounded-md border border-slate-600 px-4 py-2 text-sm text-slate-200 disabled:opacity-40 hover:border-slate-400"
        >
          Back
        </button>

        {step < 2 && (
          <button
            onClick={() => setStep((s) => s + 1)}
            disabled={step === 0 && !canContinueIdentity}
            className="rounded-md bg-sky-500 px-5 py-2 text-sm font-semibold text-white disabled:opacity-40 hover:bg-sky-400"
          >
            Next
          </button>
        )}
        {step === 2 && (
          <button
            onClick={finish}
            className="rounded-md bg-green-500 px-5 py-2 text-sm font-semibold text-white hover:bg-green-400"
          >
            Create Save
          </button>
        )}
      </div>
    </div>
  );
}
