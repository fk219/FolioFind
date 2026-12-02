import { useCallback, useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../contexts/AuthProvider";
import { orderAction, getMyOrders, getSellerOrders } from "../api/orders";

const money = (value) => `$${Number(value || 0).toFixed(2)}`;

const statusTone = {
  pending: "text-brass",
  paid: "text-olive",
  fulfilled: "text-olive",
  cancelled: "text-oxblood",
  refunded: "text-muted"
};

export default function Orders() {
  const { user, token } = useContext(AuthContext);
  const [tab, setTab] = useState("purchases");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    if (!token) {
      setOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = tab === "sales" ? await getSellerOrders(token) : await getMyOrders(token);
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message || "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [tab, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const runAction = async (order, action) => {
    setBusyId(order.id);
    setError("");
    try {
      await orderAction(token, order.id, action);
      await load();
    } catch (err) {
      setError(err.message || "Could not update the order.");
    } finally {
      setBusyId("");
    }
  };

  if (!user) {
    return (
      <main className="container-editorial py-20">
        <p className="eyebrow">Orders</p>
        <h1 className="mt-4 font-serif text-5xl text-ink">Sign in to see your orders.</h1>
        <Link to="/login" className="btn-primary mt-8 inline-flex">
          Sign in
        </Link>
      </main>
    );
  }

  return (
    <main className="container-editorial py-16">
      <p className="eyebrow">Orders / {tab === "sales" ? "Sales" : "Purchases"}</p>
      <h1 className="mt-4 font-serif text-[clamp(2.8rem,5vw,4.8rem)] leading-[0.95] text-ink">
        Copies in motion.
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
        Pending orders reserve the copy. Payment marks it sold; fulfilment closes the sale;
        cancellation or a refund returns it to the shelf.
      </p>

      <div className="mt-8 flex gap-5 border-b border-line">
        {[
          ["purchases", "Purchases"],
          ["sales", "Sales"]
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            aria-pressed={tab === value}
            className={`-mb-px border-b-2 pb-3 font-mono text-[10px] uppercase tracking-[0.14em] ${
              tab === value ? "border-oxblood text-oxblood" : "border-transparent text-muted"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 text-sm text-oxblood" role="alert">{error}</p>}

      {loading ? (
        <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Loading orders.</p>
      ) : orders.length === 0 ? (
        <div className="mt-10 border border-line bg-white/60 p-8">
          <p className="font-serif text-2xl text-ink">No {tab} yet.</p>
          <Link to="/shop" className="btn-outline mt-5 inline-flex">
            Browse the shop
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => (
            <article key={order.id} className="border border-line bg-white/70 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-serif text-2xl text-ink">{order.bookTitle}</p>
                  <p className="mt-1 text-sm text-muted">{order.bookAuthor} · {order.condition}</p>
                  <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    {tab === "sales" ? `Buyer: ${order.buyerName}` : `Seller: ${order.sellerName}`} ·{" "}
                    {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-2xl tabular-nums text-oxblood">{money(order.amount)}</p>
                  <p className={`mt-1 font-mono text-[9px] uppercase tracking-[0.14em] ${statusTone[order.status] || "text-muted"}`}>
                    {order.status}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-sm text-muted">
                Ship to {order.shipping.name}, {order.shipping.address}, {order.shipping.city}{" "}
                {order.shipping.postalCode}, {order.shipping.country}
              </p>

              <div className="mt-4 flex flex-wrap gap-3">
                {tab === "purchases" && order.status === "pending" && (
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void runAction(order, "cancel")}
                    className="btn-outline min-h-9 px-3 py-1.5 text-[10px]"
                  >
                    Cancel order
                  </button>
                )}
                {tab === "sales" && order.status === "pending" && (
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void runAction(order, "pay")}
                    className="btn-primary min-h-9 px-3 py-1.5 text-[10px]"
                  >
                    Mark paid
                  </button>
                )}
                {tab === "sales" && order.status === "paid" && (
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void runAction(order, "fulfill")}
                    className="btn-primary min-h-9 px-3 py-1.5 text-[10px]"
                  >
                    Mark fulfilled
                  </button>
                )}
                {tab === "sales" && ["paid", "fulfilled"].includes(order.status) && (
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => void runAction(order, "refund")}
                    className="btn-outline min-h-9 px-3 py-1.5 text-[10px]"
                  >
                    Refund
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
