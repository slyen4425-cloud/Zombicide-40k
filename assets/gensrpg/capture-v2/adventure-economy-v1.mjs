// Monster Capture V2 — optional economy / merchants configuration.
// AdventureRules and AdventureSession remain the only gameplay data owners.
// No NPC placement, separate currency wallet, inventory or save system here.
export const DEFAULT_ADVENTURE_ECONOMY_V1=Object.freeze({
 currency:Object.freeze({singular:'pièce',plural:'pièces'}),
 merchants:Object.freeze([])
});
const obj=(v,name)=>{
 if(!v||typeof v!=='object'||Array.isArray(v))throw new TypeError(name+' must be an object');
 return v;
};
const exact=(v,keys,name)=>{
 obj(v,name);
 const received=Object.keys(v);
 if(received.some(k=>!keys.includes(k))||keys.some(k=>!Object.hasOwn(v,k)))
  throw new TypeError(name+' fields must be '+keys.join(', '));
 return v;
};
const integer=(v,name,min=0,max=Number.MAX_SAFE_INTEGER)=>{
 if(!Number.isSafeInteger(v)||v<min||v>max)throw new RangeError(name+' must be an integer in ['+min+','+max+']');
 return v;
};
const id=(v,name)=>{
 if(typeof v!=='string'||v.length>130||!/^[a-z0-9][a-z0-9_:.-]*$/i.test(v))
  throw new RangeError(name+' must be a safe ID');
 return v;
};
const title=(v,name,max=80)=>{
 if(typeof v!=='string'||!v.trim()||v.trim().length>max)
  throw new RangeError(name+' must be non-empty (max '+max+' chars)');
 return v.trim();
};
const freeze=v=>{
 if(v&&typeof v==='object'){for(const value of Object.values(v))freeze(value);Object.freeze(v);}
 return v;
};

// An alternate resource is an existing Adventure item in inventory.items,
// not a second counter or a separate item registry. Cost lines reference IDs.
export function normalizeAdventureEconomyV1(input,lootItems=[]){
 const source=exact(input??DEFAULT_ADVENTURE_ECONOMY_V1,['currency','merchants'],'economy');
 const currency=exact(source.currency,['singular','plural'],'economy.currency');
 const singular=title(currency.singular,'currency.singular',40);
 const plural=title(currency.plural,'currency.plural',40);
 if(!Array.isArray(lootItems)||!Array.isArray(source.merchants))
  throw new TypeError('Economy items and merchants must be arrays');
 const existing=new Set(lootItems.map(item=>id(item.id,'economy item.id')));
 const isCommodity=commodity=>existing.has(commodity)||
  (commodity.startsWith('fragment:')&&commodity.length>'fragment:'.length);
 const seen=new Set();
 const merchants=source.merchants.map((raw,i)=>{
  obj(raw,'economy.merchants['+i+']');
  const merchantId=id(raw.id,'merchant.id');
  if(seen.has(merchantId))throw new RangeError('Duplicate merchant ID '+merchantId);
  seen.add(merchantId);
  // The simple merchant owns only a checked list and two percentage sliders.
  // Historical merchants retain their exact authored offers/stocks/resources.
  if(Object.hasOwn(raw,'itemIds')){
   const baseFields=['id','name','itemIds','sellPercent','buyPercent'];
   const hasFragmentPrices=Object.hasOwn(raw,'fragmentPrices');
   const hasItemStocks=Object.hasOwn(raw,'itemStocks');
   const m=exact(raw,[...baseFields,
    ...(hasFragmentPrices?['fragmentPrices']:[]),
    ...(hasItemStocks?['itemStocks']:[])], 'economy.merchants['+i+']');
   if(!Array.isArray(m.itemIds))throw new TypeError('merchant.itemIds must be an array');
   const items=new Set();
   for(const item of m.itemIds){
    const itemId=id(item,'merchant.itemId');
    if(!isCommodity(itemId))throw new RangeError('Merchant item missing from loot.items or official fragments: '+itemId);
    if(items.has(itemId))throw new RangeError('Duplicate merchant item '+itemId);
    items.add(itemId);
   }
   // A fragment is NOT a duplicate loot.items record: its catalog key is
   // fragment:<officialSpeciesId>. The merchant owns only its purchase price.
   const fragmentPrices={};
   if(hasFragmentPrices){
    obj(m.fragmentPrices,'merchant.fragmentPrices');
    for(const [fragmentId,price] of Object.entries(m.fragmentPrices)){
     id(fragmentId,'merchant.fragmentPrices ID');
     if(!fragmentId.startsWith('fragment:')||!items.has(fragmentId))
      throw new RangeError('Unselected fragment price '+fragmentId);
     fragmentPrices[fragmentId]=integer(price,'merchant.fragment price',1,100000000);
    }
   }
   for(const itemId of items)if(itemId.startsWith('fragment:')&&
     !Object.hasOwn(fragmentPrices,itemId))
    throw new RangeError('Missing merchant fragment price '+itemId);
   const itemStocks={};
   if(hasItemStocks){
    obj(m.itemStocks,'merchant.itemStocks');
    for(const [stockId,count] of Object.entries(m.itemStocks)){
     id(stockId,'merchant.itemStocks ID');
     if(!items.has(stockId))throw new RangeError('Stock for unselected merchant item '+stockId);
     itemStocks[stockId]=integer(count,'merchant item stock',0,100000000);
    }
   }
   return {id:merchantId,name:title(m.name,'merchant.name'),
    itemIds:[...items],sellPercent:integer(m.sellPercent,'merchant.sellPercent',-100,200),
    buyPercent:integer(m.buyPercent,'merchant.buyPercent',-100,200),
    ...(hasFragmentPrices?{fragmentPrices}:{}),...(hasItemStocks?{itemStocks}:{})};
  }
  const m=exact(raw,['id','name','buysItems','offers'],'economy.merchants['+i+']');
  if(typeof m.buysItems!=='boolean')throw new TypeError('merchant.buysItems must be boolean');
  if(!Array.isArray(m.offers))throw new TypeError('merchant.offers must be an array');
  const offered=new Set();
  const offers=m.offers.map((rawOffer,j)=>{
   const offer=exact(rawOffer,['itemId','currencyPrice','resourceCosts','stock'],
    'merchant.offers['+j+']');
   const itemId=id(offer.itemId,'offer.itemId');
   if(!isCommodity(itemId))throw new RangeError('Merchant item missing from loot.items: '+itemId);
   if(offered.has(itemId))throw new RangeError('Duplicate merchant offer '+itemId);
   offered.add(itemId);
   const currencyPrice=integer(offer.currencyPrice,'offer.currencyPrice',0,100000000);
   if(offer.stock!==null)integer(offer.stock,'offer.stock',0,100000000);
   if(!Array.isArray(offer.resourceCosts))
    throw new TypeError('merchant resourceCosts must be an array');
   const resourceIds=new Set();
   const resourceCosts=offer.resourceCosts.map(cost=>{
    exact(cost,['itemId','quantity'],'offer.resourceCost');
    const resourceId=id(cost.itemId,'resourceCost.itemId');
    if(!isCommodity(resourceId))throw new RangeError('Unknown resource item: '+resourceId);
    if(resourceId===itemId)throw new RangeError('An item cannot pay for itself');
    if(resourceIds.has(resourceId))throw new RangeError('Duplicate resource cost '+resourceId);
    resourceIds.add(resourceId);
    return {itemId:resourceId,quantity:integer(cost.quantity,'resourceCost.quantity',1,9999)};
   });
   if(currencyPrice===0&&resourceCosts.length===0)
    throw new RangeError('Merchant offer must have a currency or resource price');
   return {itemId,currencyPrice,resourceCosts,stock:offer.stock};
  });
  return {id:merchantId,name:title(m.name,'merchant.name'),buysItems:m.buysItems,offers};
 });
 return freeze({currency:{singular,plural},merchants});
}
// Same price function for transactions, merchant screen and author preview.
// Rounding is per unit before quantity multiplication, never on the total.
export function adventureMerchantPriceV1(baseValue,percent){
 integer(baseValue,'item.saleValue',0,100000000);
 integer(percent,'merchant.pricePercent',-100,200);
 return integer(Math.round(baseValue*(100+percent)/100),'merchant.unitPrice',0,300000000);
}
const multiply=(a,b,name)=>{
 const n=a*b;
 if(!Number.isSafeInteger(n))throw new RangeError(name+' overflow');
 return n;
};
const add=(a,b,name)=>{
 const n=a+b;
 if(!Number.isSafeInteger(n)||n<0)throw new RangeError(name+' overflow');
 return n;
};

// Pure transaction. The caller (Adventure contract) validates the session,
// commits the returned session with its existing Core storage, and supplies
// a unique actionId to make retries idempotent.
export function tradeAdventureMerchantInventoryV1({
 session,merchantId,itemId,kind,quantity=1,actionId,now
}={}){
 const state=obj(session,'AdventureSession');
 const action=id(actionId,'merchant actionId');
 const previous=state.processedMerchantActions??[];
 if(!Array.isArray(previous))throw new TypeError('Invalid merchant action history');
 if(previous.includes(action))return {applied:false,session:state,receipt:null};
 if(state.status==='finished')throw new RangeError('Cannot trade in a finished adventure');
 const economy=normalizeAdventureEconomyV1(state.rules?.economy,state.rules?.loot?.items);
 const merchant=economy.merchants.find(m=>m.id===id(merchantId,'merchantId'));
 if(!merchant)throw new RangeError('Unknown merchant '+merchantId);
 const target=id(itemId,'trade itemId');
 const count=integer(quantity,'trade quantity',1,9999);
 const definition=state.rules.loot.items.find(item=>item.id===target);
 if(!definition&&!target.startsWith('fragment:'))
  throw new RangeError('Unknown trade item '+target);
 const inventory=obj(state.inventory,'inventory'),original=obj(inventory.items,'inventory.items');
 const items={...original};
 let currency=integer(inventory.currency,'inventory.currency');
 const stocks=state.merchantStocks??{};
 let nextStocks=stocks;
 let paidCurrency=0;
 const paidResources=[];
 if(kind==='buy'){
  const offer=Object.hasOwn(merchant,'itemIds')
   ?(merchant.itemIds.includes(target)
     ?{itemId:target,currencyPrice:adventureMerchantPriceV1(
        definition?.saleValue??merchant.fragmentPrices?.[target],
        merchant.sellPercent),resourceCosts:[],
        stock:merchant.itemStocks?.[target]??null}
     :null)
   :merchant.offers.find(x=>x.itemId===target);
  if(!offer)throw new RangeError('Merchant does not offer this item');
  const remaining=offer.stock===null?null:
   Math.min(stocks[merchant.id]?.[target]??offer.stock,offer.stock);
  if(remaining!==null&&remaining<count)throw new RangeError('Merchant out of stock');
  paidCurrency=multiply(offer.currencyPrice,count,'currency purchase');
  if(currency<paidCurrency)throw new RangeError('Insufficient currency');
  for(const cost of offer.resourceCosts){
   const needed=multiply(cost.quantity,count,'resource purchase');
   if((items[cost.itemId]??0)<needed)throw new RangeError('Insufficient resource '+cost.itemId);
   paidResources.push({itemId:cost.itemId,quantity:needed});
  }
  currency-=paidCurrency;
  for(const cost of paidResources){
   const left=items[cost.itemId]-cost.quantity;
   if(left===0)delete items[cost.itemId];else items[cost.itemId]=left;
  }
  items[target]=add(items[target]??0,count,'purchased items');
  if(remaining!==null){
   nextStocks={...stocks,[merchant.id]:{...(stocks[merchant.id]??{}),[target]:remaining-count}};
  }
 }else if(kind==='sell'){
  if(!Object.hasOwn(merchant,'itemIds')&&!merchant.buysItems)
   throw new RangeError('Merchant does not buy items');
  if(!definition)throw new RangeError('Fragment resale has no authored saleValue');
  if((items[target]??0)<count)throw new RangeError('Insufficient items to sell');
  const price=Object.hasOwn(merchant,'itemIds')
   ?adventureMerchantPriceV1(definition.saleValue,merchant.buyPercent)
   :integer(definition.saleValue,'item.saleValue',0,100000000);
  if(price===0)throw new RangeError('Item has no resale value');
  paidCurrency=multiply(price,count,'resale currency');
  currency=add(currency,paidCurrency,'wallet currency');
  const left=items[target]-count;
  if(left===0)delete items[target];else items[target]=left;
 }else throw new RangeError('Unknown merchant transaction');
 const iso=now??state.updatedAt;
 if(typeof iso!=='string'||!Number.isFinite(Date.parse(iso)))
  throw new TypeError('Merchant transaction requires an ISO timestamp');
 const updated={...state,updatedAt:iso,inventory:{...inventory,currency,items},
  ...(nextStocks===stocks?{}:{merchantStocks:nextStocks}),
  processedMerchantActions:[...previous,action]};
 const receipt=freeze({actionId:action,merchantId:merchant.id,itemId:target,
  kind,quantity:count,currencyAmount:paidCurrency,resourceCosts:paidResources});
 return {applied:true,session:freeze(updated),receipt};
}
