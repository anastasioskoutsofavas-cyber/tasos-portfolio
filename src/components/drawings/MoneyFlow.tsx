import s from "./drawings.module.css";

/** An arrow, pointing right before CSS turns it; `both` draws a head at each end. */
function Arrow({ area, both = false }: { area: string; both?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`${s.arrow} ${s[area]}`} aria-hidden="true" focusable="false">
      <path d={both ? "M4 12h16M15 7l5 5-5 5M9 7l-5 5 5 5" : "M3 12h17M15 7l5 5-5 5"} className={s.line} />
    </svg>
  );
}

function Node({ area, name, detail }: { area: string; name: string; detail: string }) {
  return (
    <li className={`${s.node} ${s[area]}`}>
      <strong className={s.name}>{name}</strong>
      <span className={s.detail}>{detail}</span>
    </li>
  );
}

/** Where a guest's money and a stay's nights go. */
export function MoneyFlow() {
  return (
    <figure className={s.drawing} data-drawing="money">
      <h3 className={s.title}>Where the money and the nights go</h3>
      <div className={s.lanes}>
        <div>
          <h4 className={s.laneTitle}>The money</h4>
          <ol className={`${s.lane} ${s.moneyLane}`}>
            <Node area="a" name="The guest" detail="Books on samothraki.com and pays on Stripe’s own page" />
            <Arrow area="b" />
            <Node area="c" name="Stripe" detail="Takes the payment" />
            <Arrow area="d1" />
            <Arrow area="d2" />
            <Node area="e1" name="The host" detail="Gets the host’s share, in the host’s own Stripe account" />
            <Node area="e2" name="samothraki.com" detail="Keeps a commission set per stay" />
          </ol>
        </div>
        <div>
          <h4 className={s.laneTitle}>The nights</h4>
          <ol className={`${s.lane} ${s.nightsLane}`}>
            <Node area="a" name="The stay’s calendar" detail="On samothraki.com, with the nights the host closed" />
            <Arrow area="d1" both />
            <Arrow area="d2" both />
            <Node area="e1" name="Airbnb" detail="Kept in step" />
            <Node area="e2" name="Booking.com" detail="Kept in step" />
          </ol>
          <p className={s.badge}>
            <svg viewBox="0 0 24 24" className={s.badgeIcon} aria-hidden="true" focusable="false">
              <path d="M5 12.5l4.5 4.5L19 7.5" className={s.line} />
            </svg>
            Never double-booked
          </p>
        </div>
      </div>
    </figure>
  );
}
