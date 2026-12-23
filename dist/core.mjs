import { UIError } from './i18n.mjs';

// The application only supports this verified Portaldot V3 testnet endpoint.
export const CHAIN = {chainId:'0x190f1ca9',chainName:'Portaldot V3 Testnet',nativeCurrency:{name:'Test POT V3',symbol:'tPOTv3',decimals:18},rpcUrls:['https://test-evm-rpc-v3.portaldot.dev']};
export const TEST_TOKEN = Object.freeze({name:'MintBourse Test',symbol:'MBTEST',supply:'1000000'});

export function validate(name,symbol,supply){
 name=name.trim();symbol=symbol.trim().toUpperCase();supply=supply.trim();
 if(!name||new TextEncoder().encode(name).length>64||/[\x00-\x1f\x7f]/.test(name))throw new UIError('invalidName');
 if(!/^[A-Z0-9]{2,12}$/.test(symbol))throw new UIError('invalidSymbol');
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(supply))throw new UIError('invalidSupply');
 const n=BigInt(supply.replaceAll(',',''));
 if(n<1n||n>1000000000000n)throw new UIError('invalidSupply');
 return {name,symbol,supply:n.toString(),raw:n*10n**18n};
}
export function parseCommand(command){
 const parts=command.split(/[|｜]/).map(x=>x.trim());
 if(parts.length!==3)throw new UIError('invalidCommand');
 return validate(...parts);
}
export function isTestnet(chain){try{return BigInt(chain)===420420777n}catch{return false}}
