import { getFavourites } from "@/lib/data/favourites";
import { FavouritesClient } from "./_components/FavouritesClient";
import { requireUserId } from "@/lib/auth/sessionManager";

export default async function FavouritesPage() {
  const userId = await requireUserId();
  return <FavouritesClient jobs={await getFavourites(userId)} />;
}
