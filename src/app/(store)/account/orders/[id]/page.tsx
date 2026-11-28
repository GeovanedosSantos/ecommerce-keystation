import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getUserOrderDetail } from "@/core/modules/order/history.service";
import { getCurrentAccountProfile } from "../../data";
import { OrderDetailContent } from "./OrderDetailContent";

export const metadata: Metadata = {
  title: "Detalhes do Pedido | KeyStation",
  description: "Jogos, pagamento e reembolso de um pedido no KeyStation.",
};

async function OrderDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await getCurrentAccountProfile();
  const order = await getUserOrderDetail(profile.userId, id);
  if (!order) notFound();

  return <OrderDetailContent profile={profile} order={order} />;
}

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <OrderDetailLoader params={params} />
    </Suspense>
  );
}
