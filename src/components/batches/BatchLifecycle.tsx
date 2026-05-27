const DOT_COLORS = ["bg-amber-400", "bg-orange-500", "bg-fuchsia-500", "bg-green-500"];

export function BatchLifecycle({ activeStep }: { activeStep: number }) {
  return (
    <div className="mt-4 flex items-center gap-0 px-1">
      {DOT_COLORS.map((color, i) => {
        const lit = i <= activeStep;
        return (
          <div key={i} className="flex flex-1 items-center">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                lit ? color : "bg-slate-200"
              }`}
            />
            {i < DOT_COLORS.length - 1 ? (
              <span
                className={`mx-0.5 h-0.5 flex-1 rounded ${
                  i < activeStep ? "bg-slate-300" : "bg-slate-100"
                }`}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
