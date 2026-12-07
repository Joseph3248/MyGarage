export function Field({
  label, name, type = "text", defaultValue, required, errors, autoComplete, placeholder, step,
}: {
  label: string; name: string; type?: string; defaultValue?: string | number | null;
  required?: boolean; errors?: string[]; autoComplete?: string; placeholder?: string; step?: string;
}) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input
        id={name} name={name} type={type} required={required}
        defaultValue={defaultValue ?? ""} autoComplete={autoComplete} placeholder={placeholder} step={step}
        className="input"
      />
      {errors?.[0] && <p className="text-sm mt-1 ml-1 text-danger">{errors[0]}</p>}
    </div>
  );
}
