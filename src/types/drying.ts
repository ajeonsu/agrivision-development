/**
 * - 'DRYING_ONLY': Customer rents dryer, pays fee, keeps palay (no inventory impact).
 * - 'PALAY_BUYING': Purchased wet palay dried in-house and moved to Palay Selling inventory.
 */
export type BatchSourceType = "DRYING_ONLY" | "PALAY_BUYING";
export type HarvestSeason = "WET_SEASON" | "DRY_SEASON";
export type DryerMethod = "MECHANICAL" | "SOLAR";
export type DryerUnitStatus = "VACANT" | "IN_USE" | "MAINTENANCE";
export type BatchStatus = "SCHEDULED" | "IN_PROGRESS" | "UNLOADED" | "SETTLED";
export type ServicePaymentStatus = "UNBILLED" | "PENDING_PAYMENT" | "PAID";

/**
 * Dryer Asset Definition
 */
export interface DryerUnit {
    id: string;
    name: string; // e.g. "Mechanical Dryer #1", "Solar Area A (Half)"
    method: DryerMethod;
    capacityBags: number;
    status: DryerUnitStatus;
    currentBatchId?: string;
}

/**
 * Core Drying Batch Tracking Model
 */
export interface DryingBatch {
    id: string;
    batchNumber: string;
    sourceType: BatchSourceType;
    season: HarvestSeason;
    dryerUnitId: string;
    dryerUnitName: string;
    status: BatchStatus;

    // SOURCE LINKING
    // If sourceType === 'DRYING_ONLY'
    customerName?: string;
    customerContact?: string;
    // If sourceType === 'PALAY_BUYING'
    palayBuyingTransactionId?: string; // Foreign key linking to Palay Buying record

    // LOGISTICS & QUANTITY
    truckPlateNumber?: string;
    initialBags: number;
    initialWeightKg: number;

    // STEP 1: LOADING DATA
    loadingTimestamp: string; // ISO String or ISO Date
    initialMoistureContent: number; // e.g., 25.5 (%)
    targetMoistureContent: number; // Default: 14.0 (%)
    loadedByStaffId: string;

    // STEP 2: UNLOADING DATA (Filled when batch is completed)
    unloadingTimestamp?: string;
    finalMoistureContent?: number; // e.g., 14.0 (%)
    finalWeightKg?: number; // Calculated net dry weight
    unloadedByStaffId?: string;

    // TIMING DURATION METRICS
    estimatedHoursToDry?: number;
    actualDurationHours?: number;

    // BILLING & COST TRACKING LINK
    isSettled: boolean;
    settlementId?: string;
    createdAt: string;
    updatedAt: string;
}

/**
 * Queue / Scheduling Model
 */
export interface DryingScheduleItem {
    id: string;
    scheduledDate: string; // YYYY-MM-DD
    sourceType: BatchSourceType;
    season: HarvestSeason;
    preferredMethod: DryerMethod;
    targetDryerUnitId?: string;
    customerOrSupplierName: string;
    estimatedBags: number;
    priority: "SAME_DAY_WALK_IN" | "ADVANCE_RESERVATION";
    notes?: string;
    isConvertedToLiveBatch: boolean;
    convertedBatchId?: string;
}

/**
 * Settlement & Financial Transaction Model
 */
export interface DryingTransactionSettlement {
    id: string;
    batchId: string;
    batchNumber: string;
    sourceType: BatchSourceType;
    settlementDate: string;

    // IF TYPE = 'DRYING_ONLY' (Customer Revenue)
    dryingRatePerBag?: number;
    dryingRatePerKg?: number;
    grossServiceFee?: number;
    discountAmount?: number;
    netServiceFeeCharged?: number;
    paymentStatus?: ServicePaymentStatus;
    officialReceiptNumber?: string;

    // IF TYPE = 'PALAY_BUYING' (In-House Cost Basis Allocation)
    fuelCostPhp?: number; // Diesel/Biomass consumed
    electricityCostPhp?: number; // Power utility cost
    laborCostPhp?: number; // Dryer operator shift pay
    totalInternalOperationalCost: number; // Added to inventory cost basis

    // MOVEMENT TO SELLING INVENTORY
    pushedToSellingInventory: boolean;
    inventoryLotId?: string;

    processedByUserId: string;
    notes?: string;
}