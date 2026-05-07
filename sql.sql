case
  when {transaction.recordtype} = 'inventorytransfer' then (
    case
      when {transaction.amount} > 0 then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0) * -1
      else NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)
    end
  )
  when {transaction.recordtype} = 'inventoryadjustment' then (
    case
      when {transaction.amount} > 0 then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)
      else NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0) * -1
    end
  )
  else (
    case 
      when {transaction.recordtype} = 'itemreceipt' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)
      when {transaction.recordtype} = 'creditmemo' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)
      when {transaction.recordtype} = 'cashrefund' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)
      when {transaction.recordtype} = 'check' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)
      when {transaction.recordtype} = 'vendorbill' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)
    else NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0) * -1
    end
  )
end
 -- when { transaction.recordtype } = 'inventoryadjustment' then(
--   case
--     when { transaction.amount } < NULLIF(
--       { inventorynumber.custitemnumber_pm_inv_number_weight },
--       0
--     ) * - 1else NULLIF(
--       { inventorynumber.custitemnumber_pm_inv_number_weight },
--       0
--     )
--   end
-- )
-- else 0
end