import ProfileAvatar from "@/components/atoms/ProfileAvatar/ProfileAvatar";
import Rating from "@/components/molecules/Rating/Rating";
import { displayOrderValue } from "../../helpers/orderDisplay";
import type { OrderProduct } from "../../types/order";

const MerchantsInfo = ({ product }: { product: OrderProduct }) => (
  <div className="flex min-w-0 max-w-full items-center gap-2">
    <div className="shrink-0 md:hidden">
      <ProfileAvatar variant="very-small" profileImage="" />
    </div>
    <div className="flex min-w-0 flex-wrap gap-2 max-md:flex-col md:items-center">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs text-[#5E625F]">{displayOrderValue(product.merchantName)}</p>
        {product.merchantRating == null ? <span className="text-xs text-[#737774]">N/A</span> : <Rating rating={product.merchantRating} />}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="shrink-0 whitespace-nowrap font-exo text-[10px]">
          {displayOrderValue(product.merchantReviewCount)} reviews
        </span>
        <span className="shrink-0 whitespace-nowrap font-exo text-[10px]">
          {displayOrderValue(product.totalUnitsSoldAtPurchase)} items sold
        </span>
      </div>
    </div>
  </div>
);

export default MerchantsInfo;
