"use client";

import { useState, useRef, useEffect } from "react";
import { Search, ChevronDown, Check, X } from "lucide-react";
import type { Procurement } from "@/types/database";

interface BuyingComboboxProps {
    buyingList: Procurement[];
    selectedId: string;
    onSelect: (id: string) => void;
}

export function BuyingRecordCombobox({ buyingList, selectedId, onSelect }: BuyingComboboxProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState("");
    const dropdownRef = useRef<HTMLDivElement>(null);

    const selectedRecord = (buyingList || []).find((b) => b.id === selectedId);

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Multi-field real-time filter
    const filteredList = (buyingList || []).filter((b) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        const farmer = (b.farmer_name || "").toLowerCase();
        const plate = (b.truck_plate || "").toLowerCase();
        const date = (b.procured_at || "").toLowerCase();
        const weight = String(b.weight_kg || "");
        const total = String(b.total_amount || "");

        return (
            farmer.includes(q) ||
            plate.includes(q) ||
            date.includes(q) ||
            weight.includes(q) ||
            total.includes(q)
        );
    });

    return (
        <div ref={dropdownRef} className="relative w-full">
            {/* Hidden input to pass buying_id on form submission */}
            <input type="hidden" name="buying_id" value={selectedId} />

            {/* Combobox Trigger Button */}
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className="w-full flex items-center justify-between rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
                <span className="truncate">
                    {selectedRecord
                        ? `${selectedRecord.procured_at} · ${selectedRecord.farmer_name} · ${selectedRecord.truck_plate ?? "No Plate"} · ${Number(selectedRecord.weight_kg).toLocaleString()} kg @ ₱${selectedRecord.price_per_kg}/kg`
                        : "-- Select Unsold Palay Buying Batch (or Direct Sale) --"}
                </span>
                <div className="flex items-center gap-1 text-slate-400">
                    {selectedId && (
                        <X
                            className="h-4 w-4 hover:text-red-500"
                            onClick={(e) => {
                                e.stopPropagation();
                                onSelect("");
                            }}
                        />
                    )}
                    <ChevronDown className="h-4 w-4" />
                </div>
            </button>

            {/* Dropdown Popup */}
            {isOpen && (
                <div
                    className="absolute left-0 right-0 z-50 mt-1 max-h-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl ring-1 ring-black/5"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Search Box */}
                    <div className="flex items-center border-b border-slate-100 bg-slate-50 px-3 py-2">
                        <Search className="h-4 w-4 text-slate-400 mr-2 shrink-0" />
                        <input
                            type="text"
                            autoFocus
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search farmer name, truck plate, weight, date..."
                            className="w-full bg-transparent text-sm font-medium text-slate-800 outline-none placeholder:text-slate-400"
                        />
                    </div>

                    {/* Options List */}
                    <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 py-1">
                        <div
                            onClick={() => {
                                onSelect("");
                                setIsOpen(false);
                                setSearch("");
                            }}
                            className="cursor-pointer px-3.5 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100"
                        >
                            -- Direct Sale / Unlinked Buying Batch --
                        </div>

                        {filteredList.length === 0 ? (
                            <div className="px-3.5 py-4 text-center text-sm font-medium text-slate-400">
                                No unsold buying records match your search.
                            </div>
                        ) : (
                            filteredList.map((b) => {
                                const isSelected = b.id === selectedId;
                                return (
                                    <div
                                        key={b.id}
                                        onClick={() => {
                                            onSelect(b.id);
                                            setIsOpen(false);
                                            setSearch("");
                                        }}
                                        className={`flex cursor-pointer items-center justify-between px-3.5 py-2.5 text-sm transition hover:bg-blue-50/70 ${isSelected ? "bg-blue-50 font-bold text-blue-900" : "text-slate-700"
                                            }`}
                                    >
                                        <div>
                                            <div className="font-bold text-slate-900">
                                                {b.farmer_name} · <span className="font-mono text-xs text-blue-800">{b.truck_plate ?? "No Plate"}</span>
                                            </div>
                                            <div className="text-xs text-slate-500">
                                                {b.procured_at} · {Number(b.weight_kg).toLocaleString()} kg @ ₱{b.price_per_kg}/kg
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="font-black text-blue-950 text-sm">
                                                ₱{Number(b.total_amount).toLocaleString()}
                                            </div>
                                            {isSelected && <Check className="ml-auto h-4 w-4 text-blue-600" />}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}