"use client";
import AddHoldingModal from "@/components/AddHoldingModal";
import FundamentalsPanel from "@/components/FundamentalsPanel";
import SearchModal from "@/components/SearchModal";
import { useUI } from "@/context/UIContext";

export default function GlobalModals() {
  const {
    searchOpen, closeSearch,
    activeSymbol, openFundamentals, closeFundamentals,
    holdingForm, openHoldingForm, closeHoldingForm,
  } = useUI();

  return (
    <>
      {activeSymbol && (
        <FundamentalsPanel
          key={activeSymbol}
          symbol={activeSymbol}
          onClose={closeFundamentals}
        />
      )}
      {searchOpen && (
        <SearchModal
          onClose={closeSearch}
          onViewFundamentals={(sym) => {
            closeSearch();
            openFundamentals(sym);
          }}
          onAddHolding={(initial) => {
            closeSearch();
            openHoldingForm({ mode: "add", initial });
          }}
        />
      )}
      {holdingForm && <AddHoldingModal form={holdingForm} onClose={closeHoldingForm} />}
    </>
  );
}
