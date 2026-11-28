import { Suspense } from "react";
import type { Metadata } from "next";
import { listUserOrders } from "@/core/modules/order/history.service";
import { getCurrentAccountProfile } from "../data";
import { OrdersContent } from "./OrdersContent";

export const metadata: Metadata = {
  title: "Meus Pedidos | KeyStation",
  description: "Acompanhe suas compras e acesse os detalhes de cada pedido no KeyStation.",
};

async function OrdersLoader() {
  const profile = await getCurrentAccountProfile();
  const orders = await listUserOrders(profile.userId);
  return <OrdersContent profile={profile} orders={orders} />;
}

export default function OrdersPage() {
  return (
    <Suspense fallback={null}>
      <OrdersLoader />
    </Suspense>
  );
}
