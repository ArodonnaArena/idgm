"use client";

/** A GET form that applies a dropdown or tick-box choice as soon as it changes. Typing still waits for Enter,
 *  and the submit button stays for anyone without JavaScript. */
export function AutoSubmitForm(props: React.ComponentProps<"form">) {
  return (
    <form
      {...props}
      onChange={(e) => {
        const t = e.target as HTMLElement;
        if (t instanceof HTMLSelectElement || (t instanceof HTMLInputElement && t.type === "checkbox")) e.currentTarget.requestSubmit();
      }}
    />
  );
}
