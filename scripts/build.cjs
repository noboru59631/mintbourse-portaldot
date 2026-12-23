const fs = require('fs');
const solc = require('solc');
const source = fs.readFileSync('contracts/StudioToken.sol','utf8');
const input={language:'Solidity',sources:{'StudioToken.sol':{content:source}},settings:{optimizer:{enabled:true,runs:200},evmVersion:'paris',outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}};
const result=JSON.parse(solc.compile(JSON.stringify(input),{import:(path)=>{try{return {contents:fs.readFileSync('node_modules/'+path,'utf8')}}catch{return {error:'Missing '+path}}}}));
if(result.errors?.some(e=>e.severity==='error'))throw new Error(result.errors.map(e=>e.formattedMessage).join('\n'));
const c=result.contracts['StudioToken.sol'].StudioToken;
fs.writeFileSync('dist/assets/token.json',JSON.stringify({compiler:solc.version(),evmVersion:'paris',abi:c.abi,bytecode:'0x'+c.evm.bytecode.object,runtime:'0x'+c.evm.deployedBytecode.object}));
fs.copyFileSync('contracts/StudioToken.sol','dist/assets/StudioToken.sol');
fs.copyFileSync('node_modules/ethers/dist/ethers.min.js','dist/assets/ethers.min.js');
fs.copyFileSync('node_modules/ethers/LICENSE.md','dist/assets/ethers-LICENSE.md');
console.log('Compiled bytecode',c.evm.bytecode.object.length/2,'bytes',solc.version());

const poolInput = {
 language:'Solidity',
 sources:{
  'StudioToken.sol':{content:source},
  'MintBoursePool.sol':{content:fs.readFileSync('contracts/MintBoursePool.sol','utf8')}
 },
 settings: input.settings
};
const poolResult=JSON.parse(solc.compile(JSON.stringify(poolInput),{import:(path)=>{try{return {contents:fs.readFileSync('node_modules/'+path,'utf8')}}catch{return {error:'Missing '+path}}}}));
if(poolResult.errors?.some(e=>e.severity==='error'))throw new Error(poolResult.errors.map(e=>e.formattedMessage).join('\n'));
const pool=poolResult.contracts['MintBoursePool.sol'].MintBoursePool;
if(poolResult.contracts['StudioToken.sol'].StudioToken.evm.deployedBytecode.object!==c.evm.deployedBytecode.object)throw new Error('Token artifact mismatch');
fs.writeFileSync('dist/assets/pool.json',JSON.stringify({compiler:solc.version(),evmVersion:'paris',abi:pool.abi,bytecode:'0x'+pool.evm.bytecode.object,runtime:'0x'+pool.evm.deployedBytecode.object}));
fs.copyFileSync('contracts/MintBoursePool.sol','dist/assets/MintBoursePool.sol');
console.log('Compiled pool bytecode',pool.evm.bytecode.object.length/2,'bytes');
