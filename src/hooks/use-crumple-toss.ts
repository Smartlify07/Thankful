import { useRef, useState } from 'react'

/** Bin target, toss-hit counter and the crumple switch for the composer. */
export function useCrumpleToss(onTossed: () => void) {
  const [tossing, setTossing] = useState(false)
  const [binHits, setBinHits] = useState(0)
  const paperRef = useRef<HTMLDivElement>(null)
  const binRef = useRef<HTMLDivElement>(null)

  const handleTossed = () => {
    setTossing(false)
    setBinHits((count) => count + 1)
    onTossed()
  }

  const startToss = (allowed: boolean, busy: boolean) => {
    if (allowed && !busy) setTossing(true)
  }

  return { tossing, binHits, paperRef, binRef, handleTossed, startToss }
}
