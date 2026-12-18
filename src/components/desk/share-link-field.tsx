export type ShareLinkFieldProps = {
  url: string
}

/** Read-only gift link with a select-on-focus input. */
export function ShareLinkField({ url }: ShareLinkFieldProps) {
  return (
    <div>
      <label
        htmlFor="gift-link"
        className="mb-1.5 block font-sans text-xs font-semibold text-muted-foreground"
      >
        Gift link
      </label>
      <input
        id="gift-link"
        type="text"
        readOnly
        value={url}
        onFocus={(event) => event.currentTarget.select()}
        className="h-12 w-full rounded-[10px] border-2 border-ink bg-background px-3 font-sans text-sm font-medium text-ink selection:bg-butter focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2"
      />
    </div>
  )
}
