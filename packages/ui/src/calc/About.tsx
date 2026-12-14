import { useEffect, useRef } from 'preact/hooks';

interface Props {
  onClose: () => void;
}

/**
 * The about and help screen, opened by 2nd + about (on the enter key). It is a modal
 * <dialog>, so the browser keeps focus inside it and Escape closes it.
 */
export function About({ onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog !== null && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog ref={ref} class="about" aria-labelledby="about-title" onClose={onClose}>
      <div class="about-body">
        <header class="about-head">
          <img src="./icon.svg" alt="" width={64} height={64} />
          <h1 id="about-title">TimeCalc</h1>
        </header>
        <p class="about-tagline">An RPN time calculator designed by James, written by Claude</p>

        <h2>What it does</h2>
        <ul>
          <li>Add an interval to a timestamp to get a new timestamp</li>
          <li>Subtract two timestamps to get the interval between them</li>
          <li>Add and subtract intervals to get a new interval</li>
        </ul>

        <h2>Values</h2>
        <dl>
          <dt>Interval</dt>
          <dd>
            <code>2d3h4m</code> is 2 days, 3 hours, 4 minutes
          </dd>
          <dt>Relative timestamp</dt>
          <dd>
            <code>today+3 14:15:16</code> moves with the calendar: it is always three days from
            whatever today is
          </dd>
          <dt>Absolute timestamp</dt>
          <dd>
            <code>2026-12-13 14:15:16</code> is a fixed date and time
          </dd>
        </dl>
        <p>Each timestamp on the stack shows its day of the week, like <code>[Thu]</code>.</p>

        <h2>How RPN works</h2>
        <p>
          Type a value and press <kbd>enter</kbd> to put it on the stack. <kbd>+</kbd> and{' '}
          <kbd>−</kbd> combine the bottom two values, Y and X. If you are typing a value when you
          press one, it is used as X, so you can skip the last <kbd>enter</kbd>.
        </p>
        <p>
          Hours worked from 9:30 to 17:15: <kbd>17:15</kbd> <kbd>enter</kbd> <kbd>9:30</kbd>{' '}
          <kbd>−</kbd> gives <code>07:45</code>.
        </p>
        <p>
          Days until Christmas: <kbd>2026-12-25</kbd> <kbd>enter</kbd> <kbd>today</kbd>{' '}
          <kbd>−</kbd>.
        </p>

        <h2>The 2nd key</h2>
        <p>
          Press <kbd>2nd</kbd>, then a key with an orange label for its second action. Keys that
          can't do anything right now are greyed out.
        </p>
        <dl>
          <dt>→abs, →rel</dt>
          <dd>Fix a relative timestamp to a date, or make an absolute one relative to today</dd>
          <dt>→tot d, h, m, s</dt>
          <dd>
            Show an interval as a total, like <code>26.5h</code>, until the stack changes.{' '}
            <kbd>→int</kbd> switches back.
          </dd>
        </dl>
      </div>
      <button type="button" class="about-close" onClick={() => ref.current?.close()}>
        Close
      </button>
    </dialog>
  );
}
