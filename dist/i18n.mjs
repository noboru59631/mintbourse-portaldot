// All user-facing strings live here. English is the default; Japanese is optional.
const strings = {
  nav: ['Navigation','メニュー'], launch: ['Create token','トークン発行'], history: ['Launch history','発行履歴'], guide: ['Guide & specifications','ガイド・仕様'],
  testOnly: ['Testnet only','テストネット専用'], noReal: ['No real assets are used.','実資産は使用しません。'],
  language: ['Interface language','表示言語'], rpcChecking: ['Checking RPC','RPC 確認中'], rpcReady: ['RPC connected · #{block}','RPC 接続済 · #{block}'], rpcUnknown: ['RPC unverified','RPC 未確認'],
  connect: ['Connect wallet','ウォレット接続'], switchChain: ['Switch to testnet','テストネットに切替'],
  hero: ['Create onchain assets.','トークンを、つくる。'], subtitle: ['Launch a fixed-supply ERC-20 from your own wallet.','あなたのウォレットで発行する、シンプルな固定供給トークン。'],
  intro: ['Connect an EVM wallet (such as MetaMask) with testnet tPOTv3. You can configure your token before connecting.','発行にはMetaMaskなどのEVMウォレットとテスト用tPOTv3が必要です。接続前でも設定できます。'],
  settings: ['Token settings','発行設定'], sample: ['Load test token','テスト発行を入力'], command: ['Command input','コマンドで設定'],
  commandHelp: ['Use the format below to populate the form. No external AI service is used.','下の形式で発行設定に反映します（外部AIサービス不使用）。'],
  commandPlaceholder: ['Name | Symbol | Supply','名前 | シンボル | 発行枚数'], apply: ['Apply','反映'], example: ['Example: MintBourse Test | MBTEST | 1000000','例：MintBourse Test | MBTEST | 1000000'],
  tokenName: ['Token name','トークン名'], namePlaceholder: ['e.g. MintBourse Test','例：MintBourse Test'], symbol: ['Symbol','シンボル'], decimals: ['Decimals','小数桁'],
  initialSupply: ['Initial supply','初期発行枚数'], supplyHelp: ['Enter 1–1 trillion whole tokens. The connected wallet receives the full initial supply.','1〜1兆枚（整数）。発行した全量を接続ウォレットで受け取ります。'],
  supplyType: ['Supply type','供給タイプ'], fixed: ['Fixed supply','固定供給'], restrictedFunctions: ['Extra minting, freezing or tax','追加発行・凍結・税'], none: ['None','なし'], liquidity: ['Liquidity pool','流動性プール'], notCreated: ['Not created','作成しない'],
  prepare: ['Review & estimate gas','内容・ガスを確認'], preview: ['Launch preview','発行プレビュー'], draft: ['Draft','未発行'], totalSupply: ['Total supply','総供給量'],
  network: ['Network','ネットワーク'], standard: ['Standard','規格'], recipient: ['Recipient','発行先'], disconnected: ['Not connected','未接続'],
  balance: ['Testnet balance','テストネット残高'], unverified: ['Not checked','未確認'], requiredFunds: ['Estimated required funds','推定必要額（ガス＋預託額等）'], estimateHelp: ['RPC estimates include runtime costs such as deposits and may differ from the final fee. Check your wallet before signing.','必要額はRPCの見積りです。実際の支払い額と一致するとは限りません。署名前にウォレット表示を確認してください。'],
  finalReview: ['Final review before signing','署名前の最終確認'], consent: ['I confirm this is testnet-only and that I have rights to use the token name and symbol.','テストネットのみで発行し、名称・シンボルの使用権と発行内容を確認しました。'], deploy: ['Sign & deploy in wallet','ウォレットで署名・発行'],
  noKeys: ['MintBourse never receives or stores private keys. Deployment requires your wallet signature.','本サービスは秘密鍵を取得・保管しません。署名なしに発行されることはありません。'],
  historyHelp: ['Transactions initiated in this browser are recorded locally.','このブラウザで送信した取引を記録します。'], refresh: ['Check status','状態を確認'], emptyHistory: ['No launches yet.','まだ発行履歴はありません。'],
  walletGuide: ['Prepare your wallet','ウォレットを準備'], walletGuideText: ['Add Portaldot V3 Testnet (420420777) and obtain test tPOTv3. An existing funded testnet EVM wallet can be used.','Portaldot V3 Testnet（420420777）を追加し、テスト用tPOTv3を用意します。残高がある既存のテストネットEVMウォレットも利用できます。'],
  officialGuide: ['Official developer guide','公式開発ガイド'], deployGuide: ['Review and launch','内容を確認して発行'], deployGuideText: ['Configure, estimate, sign, then verify the receipt. Failed transactions are never automatically resubmitted.','設定 → ガス見積り → 本人署名 → レシート検証。失敗時は再送を自動実行しません。'],
  independent: ['Independent code','独立したコード'], independentText: ['Built with OpenZeppelin ERC-20 5.0.2 (MIT). Independent name and interface. Unaudited testnet prototype; token creation does not automatically create a pool.','OpenZeppelin ERC-20 5.0.2（MIT）を利用。独自UI・独自名称です。未監査のテスト版で、発行しても自動的にプールは作成されません。'],
  contract: ['Contract source','コントラクト'], license: ['License','ライセンス'], docs: ['Developer documentation (EN)','開発者ドキュメント（英語）'], footer: ['© MintBourse · Independent, unofficial, testnet-only project','© MintBourse · 独立した開発プロジェクト / 非公式・テストネット限定'],
  invalidName: ['Enter a token name of 1–64 UTF-8 bytes.','トークン名を1〜64バイトで入力してください。'], invalidSymbol: ['Use 2–12 letters or digits for the symbol.','シンボルは英数字2〜12文字で入力してください。'], invalidSupply: ['Enter a whole supply between 1 and 1 trillion.','発行枚数は1〜1兆の整数で入力してください。'], invalidCommand: ['Use the format “Name | Symbol | Supply”.','「名前 | シンボル | 発行枚数」の順に入力してください。'],
  errorGeneric: ['Unknown error','不明なエラー'], storageFailure: ['History could not be saved. Keep a copy of your transaction hash.','ブラウザに履歴を保存できません。今回のTxハッシュは必ず控えてください。'],
  balanceFailure: ['RPC read failed','RPC取得失敗'], commandApplied: ['Command applied. Review your token settings.','コマンドを設定に反映しました。内容を確認してください。'],
  walletMissing: ['No EVM wallet detected. Open this page in a browser with MetaMask or another compatible wallet.','ウォレットが見つかりません。MetaMask等を導入したブラウザで開いてください。'],
  wrongRpc: ['The official RPC returned a different chain ID.','公式RPCのChain IDが一致しません。'], wrongChain: ['Switch to Portaldot V3 Testnet.','Portaldot V3 Testnetに切り替えてください。'],
  walletNeeded: ['Connect your wallet first.','ウォレットを接続してください。'], walletRejected: ['Wallet connection was not approved.','ウォレット接続が承認されませんでした。'],
  connected: ['Connected to Portaldot V3 Testnet. Check your testnet balance.','Portaldot V3 Testnetに接続しました。テスト用tPOTv3残高を確認してください。'],
  artifactError: ['Unable to load the contract artifact.','コントラクトの読込に失敗しました。'], invalidGas: ['Invalid gas estimate.','ガス見積りが不正です。'],
  lowBalance: ['Insufficient testnet balance. Estimated requirement: {required}; balance: {balance}.','テスト用tPOTv3残高が不足しています。見積必要額 {required} / 残高 {balance}'],
  settingsChanged: ['The settings or wallet changed. Please review again.','設定またはウォレットが変化しました。確認し直してください。'],
  estimateAmount: ['About {amount} (upper estimate)','約 {amount}（上限見積り）'],
  reviewText: ['Deploy {name} ({symbol}), {supply} tokens. All initial tokens go to {sender}. This creates a new contract with zero native value.','{name} ({symbol}) を {supply} 枚発行。全量を {sender} へ。ネイティブ送金額ゼロの新規コントラクト作成取引です。'],
  estimateReady: ['Gas estimate succeeded. Review and approve in your wallet.','ガス見積りに成功しました。最終確認後、ウォレットで署名できます。'],
  pending: ['Pending confirmation','確認待ち'], unknownReceipt: ['Execution result unknown','実行結果不明'], failed: ['Failed','失敗'], addressMissing: ['Contract address unverified','アドレス未確認'],
  txMismatch: ['Transaction mismatch','Tx照合不一致'], dataMismatch: ['Deployment data mismatch','発行データ不一致'], codeMismatch: ['Runtime code unverified','コード照合未確認'], metadataMismatch: ['Token metadata mismatch','発行内容不一致'], mintMismatch: ['Initial mint event unverified','初回発行イベント未確認'],
  verified: ['Launch verified','発行確認済'], verifyDeferred: ['Verification pending','照合保留'],
  copied: ['Copied.','コピーしました。'], copyFailure: ['Copy failed. Copy the displayed value manually.','コピーできませんでした。表示された値を手動でコピーしてください。'],
  copyHash: ['Copy transaction hash','Txをコピー'], copyAddress: ['Copy contract address','アドレスをコピー'], recordAmount: ['{supply} tokens · {date}','{supply} 枚 · {date}'], block: ['Verified block: {block}','確認ブロック: {block}'],
  expired: ['The estimate expired. Review again.','見積りの有効時間が過ぎました。もう一度確認してください。'], preSignChanged: ['The signing conditions changed.','署名前の条件が変わりました。'],
  hashMissing: ['Transaction hash unavailable. Automatic resubmission is disabled.','Txハッシュを確認できません。自動再送は行いません。'], duplicatePending: ['A matching launch is still unverified. Check its status before resubmitting.','同内容の発行が未確認です。再送前に履歴の状態を確認してください。'],
  submitted: ['Signed transaction submitted. Checking its execution.','署名済みTxを送信しました。Txの実行結果を確認しています。'],
  verifiedNotice: ['Launch verified. The contract address is in your history.','発行を確認しました。コントラクトアドレスは発行履歴にあります。'],
  statusNotice: ['Transaction status: {status}. Use Check status to verify again.','Txの状態：{status}。「状態を確認」で再照合できます。'],
  deployError: ['Deployment: {error}. No automatic resubmission.','発行処理：{error} 自動再送は行いません。'], historyChecked: ['Transaction history checked.','発行履歴を照合しました。'],
  providerError: ['Wallet or RPC error: {details}','ウォレットまたはRPCエラー：{details}']
};
export const supportedLanguages=['en','ja'];
export const translationKeys=Object.keys(strings);
export function translate(key, lang='en', values={}){
  const pair=strings[key];
  const value=pair ? pair[lang==='ja'?1:0] : String(key);
  return value.replace(/\{(\w+)\}/g,(_,name)=>String(values[name]??''));
}
export class UIError extends Error{
  constructor(key, values={}){
    super(translate(key,'en',values)); this.name='UIError'; this.key=key; this.values=values;
  }
}
