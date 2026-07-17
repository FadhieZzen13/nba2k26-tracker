export function XPPreview({ xp }: { xp: number }) {
  return (
    <div className="rounded-lg border border-green-700 bg-green-900/30 p-4">
      <p className="text-xs uppercase tracking-wide text-green-300">XP This Game</p>
      <p className="mt-1 text-4xl font-bold text-green-400">+{xp}</p>
    </div>
  );
}
