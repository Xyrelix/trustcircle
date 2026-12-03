# Demo activity on Aevum testnet

Every row is a real transaction on Aevum testnet (chain 44005) against TrustCircle
[`0x5a460AEF8517f435CB738a9ECE0e1e3218D5D6Fc`](https://explorer-test.qday.info/address/0x5a460AEF8517f435CB738a9ECE0e1e3218D5D6Fc), read from the contract's events
(blocks 4748546–4755416). Members are test wallets: **Ada**, **Bayo**, **Chidi**.
"Gasless (relayer)" means the member only signed (or did nothing) and the relayer paid the gas.

Circle 3 is the one in the [demo video](../README.md); circles 1 and 2 are earlier takes and
show the same flows, including deposits covering missed rounds.

## Circle 3

| What happened | Who paid gas | Transaction |
|---|---|---|
| **Ada** creates "Demo Ajo": 0.5 tUSD8 × 3 members, rounds of 2 min | sent by Ada | [0x8de43ae5…](https://explorer-test.qday.info/tx/0x8de43ae5883cea2391a9f660f78cc86925b5736bda1415c9381003f45a7a629e) |
| Ada joins (locks deposit) | sent by Ada | [0x8de43ae5…](https://explorer-test.qday.info/tx/0x8de43ae5883cea2391a9f660f78cc86925b5736bda1415c9381003f45a7a629e) |
| Bayo joins (locks deposit) | gasless (relayer) | [0xbe3da689…](https://explorer-test.qday.info/tx/0xbe3da6893ef05f66aa5d5fafa2ef10c9e750f02d5b70569e3063ae4593f6ffda) |
| Chidi joins (locks deposit) | gasless (relayer) | [0x672589ef…](https://explorer-test.qday.info/tx/0x672589ef16e579dff049da538fa2797b2c840459cad9462e6ec3540ceffb9bed) |
| circle full, round 1 starts | gasless (relayer) | [0x672589ef…](https://explorer-test.qday.info/tx/0x672589ef16e579dff049da538fa2797b2c840459cad9462e6ec3540ceffb9bed) |
| Chidi pays round 1 (0.5 tUSD8) | gasless (relayer) | [0xadeb68a3…](https://explorer-test.qday.info/tx/0xadeb68a3439af3d40f4ca50b42fc603767e2ff74054bf7c7fc97b6a692e8384e) |
| Bayo pays round 1 (0.5 tUSD8) | gasless (relayer) | [0xb05a7c8d…](https://explorer-test.qday.info/tx/0xb05a7c8ddc73efcea3dfa09ae4e350d0860a89d758d2c15a7746dafe70e93fb3) |
| Ada pays round 1 (0.5 tUSD8) | gasless (relayer) | [0x35ba1e72…](https://explorer-test.qday.info/tx/0x35ba1e725a3f1f66d76729294cb2fcc0bd5159ba89e3787df408ba272f2c73c4) |
| **round 1 pot → Ada: 1.5 tUSD8** | gasless (relayer) | [0xd3f7fcae…](https://explorer-test.qday.info/tx/0xd3f7fcae671ea9ceecb0ca4c3c4698e9bb36ed5560ed141637c3300837b89169) |
| Ada pays round 2 (0.5 tUSD8) | gasless (relayer) | [0xe6315e23…](https://explorer-test.qday.info/tx/0xe6315e23efaf643d8baf078d158fcd95cc5a496a73a21a2fceca5928c82ddf02) |
| Bayo pays round 2 (0.5 tUSD8) | gasless (relayer) | [0xf01f4089…](https://explorer-test.qday.info/tx/0xf01f40896cb5861c8481764793860a3913cec934aea39ff29af89b9f7a7262b1) |
| Chidi misses round 2; deposit covers 0.5 tUSD8 | gasless (relayer) | [0x3e3100a6…](https://explorer-test.qday.info/tx/0x3e3100a6ed83c5039bfcc69e87f9d6c945ef01ec2a48d8c7a00858bfda40845b) |
| **round 2 pot → Bayo: 1.5 tUSD8** | gasless (relayer) | [0x3e3100a6…](https://explorer-test.qday.info/tx/0x3e3100a6ed83c5039bfcc69e87f9d6c945ef01ec2a48d8c7a00858bfda40845b) |

## Circle 2

| What happened | Who paid gas | Transaction |
|---|---|---|
| **Ada** creates "Demo Ajo": 0.5 tUSD8 × 3 members, rounds of 2 min | sent by Ada | [0x2b11fc18…](https://explorer-test.qday.info/tx/0x2b11fc1830636d4a75a18812bd0eb0fdf6c0418d02c793128976f824872c532a) |
| Ada joins (locks deposit) | sent by Ada | [0x2b11fc18…](https://explorer-test.qday.info/tx/0x2b11fc1830636d4a75a18812bd0eb0fdf6c0418d02c793128976f824872c532a) |
| Bayo joins (locks deposit) | gasless (relayer) | [0x7b366118…](https://explorer-test.qday.info/tx/0x7b366118e266660a3ba963dec0b25d167f005b68987044318e5d68b99db9b14c) |
| Chidi joins (locks deposit) | gasless (relayer) | [0xdc670fb3…](https://explorer-test.qday.info/tx/0xdc670fb34913de80c5f1e42aff04fa5a5732895fdd41f81c438ef5ba85b7ccda) |
| circle full, round 1 starts | gasless (relayer) | [0xdc670fb3…](https://explorer-test.qday.info/tx/0xdc670fb34913de80c5f1e42aff04fa5a5732895fdd41f81c438ef5ba85b7ccda) |
| Chidi pays round 1 (0.5 tUSD8) | gasless (relayer) | [0x99a4065a…](https://explorer-test.qday.info/tx/0x99a4065a72a2448ee3588a233893cf68925d498b4f09a7caf377a27f91bdd9fe) |
| Bayo pays round 1 (0.5 tUSD8) | gasless (relayer) | [0xe9c8acb0…](https://explorer-test.qday.info/tx/0xe9c8acb0259f351a2258cb2c0c6f6f0262449ab389e574ed3155ad750e1207fa) |
| Ada pays round 1 (0.5 tUSD8) | gasless (relayer) | [0x329e1b69…](https://explorer-test.qday.info/tx/0x329e1b6967f6f7639b2753cf5c3d96d55458fc4c9647684fc3698e61113dcd70) |
| **round 1 pot → Ada: 1.5 tUSD8** | gasless (relayer) | [0x2de5246b…](https://explorer-test.qday.info/tx/0x2de5246bf28e1c89457c12d09a9f4b84efc4191ac3c0f4bb71460325167e8ecc) |
| Ada pays round 2 (0.5 tUSD8) | gasless (relayer) | [0x11e3e84d…](https://explorer-test.qday.info/tx/0x11e3e84d1353e3a50758c1e0ef0866ccbce0ab57fb392c505418ce2e26d2f342) |
| Bayo pays round 2 (0.5 tUSD8) | gasless (relayer) | [0x0b549094…](https://explorer-test.qday.info/tx/0x0b549094df935c6d63cbecbca039f3bd785f91f92db147543437958e828724ee) |
| Chidi misses round 2; deposit covers 0.5 tUSD8 | gasless (relayer) | [0xe79db77b…](https://explorer-test.qday.info/tx/0xe79db77bf2883a6a2f911e8355db3645dfe448692d36ec6e8bcc1bd0dc891139) |
| **round 2 pot → Bayo: 1.5 tUSD8** | gasless (relayer) | [0xe79db77b…](https://explorer-test.qday.info/tx/0xe79db77bf2883a6a2f911e8355db3645dfe448692d36ec6e8bcc1bd0dc891139) |

## Circle 1

| What happened | Who paid gas | Transaction |
|---|---|---|
| **Ada** creates "Demo Ajo": 0.5 tUSD8 × 3 members, rounds of 2 min | sent by Ada | [0x1efcb8e6…](https://explorer-test.qday.info/tx/0x1efcb8e6513b902d8e8c7347fb50abd7c3a186159efda879c011306ddf48ec52) |
| Ada joins (locks deposit) | sent by Ada | [0x1efcb8e6…](https://explorer-test.qday.info/tx/0x1efcb8e6513b902d8e8c7347fb50abd7c3a186159efda879c011306ddf48ec52) |
| Bayo joins (locks deposit) | gasless (relayer) | [0x489d5cad…](https://explorer-test.qday.info/tx/0x489d5cadb3516de1f79d216386d0570aad3b6c05186363dffc6dfa96f8eebb68) |
| Chidi joins (locks deposit) | gasless (relayer) | [0x6da66fc7…](https://explorer-test.qday.info/tx/0x6da66fc7b772e3e402fdc40ac7402df79e1e8089dc849e1f138dd21dffd38e4b) |
| circle full, round 1 starts | gasless (relayer) | [0x6da66fc7…](https://explorer-test.qday.info/tx/0x6da66fc7b772e3e402fdc40ac7402df79e1e8089dc849e1f138dd21dffd38e4b) |
| Chidi pays round 1 (0.5 tUSD8) | gasless (relayer) | [0xe38184ae…](https://explorer-test.qday.info/tx/0xe38184ae6c7d9062a309fe8731a697ab56f20e38d0621d8807c78458bf1876e5) |
| Bayo pays round 1 (0.5 tUSD8) | gasless (relayer) | [0x0e18a17c…](https://explorer-test.qday.info/tx/0x0e18a17cdf6ef987a57fe3538f404addf56961897aa16d1c6095ea971bfc98a4) |
| Ada pays round 1 (0.5 tUSD8) | gasless (relayer) | [0x1cc57b47…](https://explorer-test.qday.info/tx/0x1cc57b47a49d5b22ad171c8ecbf395f59a6ad55063d1b545328dbde9bab2ad01) |
| **round 1 pot → Ada: 1.5 tUSD8** | gasless (relayer) | [0x5cdbf529…](https://explorer-test.qday.info/tx/0x5cdbf529fee3f05eac751c1c910b5b9826eb7e9f0ffba38f1c0c9c7e20b026d4) |
| Ada misses round 2; deposit covers 0.5 tUSD8 | gasless (relayer) | [0x243e7028…](https://explorer-test.qday.info/tx/0x243e702835e3e506517491296038f343e37d1e7e3893c3c8cda5e9b1686c3a7a) |
| Bayo misses round 2; deposit covers 0.5 tUSD8 | gasless (relayer) | [0x243e7028…](https://explorer-test.qday.info/tx/0x243e702835e3e506517491296038f343e37d1e7e3893c3c8cda5e9b1686c3a7a) |
| Chidi misses round 2; deposit covers 0.5 tUSD8 | gasless (relayer) | [0x243e7028…](https://explorer-test.qday.info/tx/0x243e702835e3e506517491296038f343e37d1e7e3893c3c8cda5e9b1686c3a7a) |
| **round 2 pot → Bayo: 1.5 tUSD8** | gasless (relayer) | [0x243e7028…](https://explorer-test.qday.info/tx/0x243e702835e3e506517491296038f343e37d1e7e3893c3c8cda5e9b1686c3a7a) |

## Withdrawals

| What happened | Who paid gas | Transaction |
|---|---|---|
| Ada withdraws 1.5 tUSD8 | gasless (relayer) | [0x5aa57798…](https://explorer-test.qday.info/tx/0x5aa57798e5f3f76683755c00eb38caf96a36debd4d4fa41f94193ece9726d11b) |
| Bayo withdraws 1.5 tUSD8 | gasless (relayer) | [0x83e119c6…](https://explorer-test.qday.info/tx/0x83e119c690f0040486652adb4b05571360a27ceba2a9c7cceeca23f9149d971f) |
| Ada withdraws 1.5 tUSD8 | gasless (relayer) | [0x0ae48d36…](https://explorer-test.qday.info/tx/0x0ae48d36b57b39454fbb490f85b556c69c18aaff90cbbe5ea79c6a30322ae3ce) |
| Bayo withdraws 1.5 tUSD8 | gasless (relayer) | [0x2b037ea1…](https://explorer-test.qday.info/tx/0x2b037ea10e49e52da13ef80082beee2216daaae58515fe06845353b63e247ed2) |
| Ada withdraws 1.5 tUSD8 | gasless (relayer) | [0xd3fc1ef9…](https://explorer-test.qday.info/tx/0xd3fc1ef92903f9d3a0e68a2cbc9542ac8c428f6f15aae694745dbddb4acb4ce2) |

**Totals:** 3 circles, 33 TrustCircle transactions, 30 of them gasless for the member.
