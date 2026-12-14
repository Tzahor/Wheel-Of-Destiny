# Changelog

## Version 14 · Relic sales, weapon sales and postgame adventures

- Selling an Epic, Legendary, Mythic or Divine relic now asks for confirmation. The prompt shows the gold price and warns when the relic is equipped.
- Weapons can be sold from Inventory for **5 gold + 2 gold per mastery rank**. Selling your equipped weapon leaves you unarmed.
- After defeating the final boss and claiming the victory prize, **Continue the journey** keeps your character, equipment, gold and victory achievement. The defeated final boss leaves the wheel. Prestige remains available from Character when you return to the road.
- The last adventure result gets half its usual weight on the next adventure wheel. Repeats are still possible, and the wedge reflects the adjusted odds.
- A hidden counter tracks adventure wheel spins and increases enemy health and attack damage. Training, treasure and reward spins do not advance it. Existing saves started the counter at zero.

## Version 15 · Enemy weaknesses and bulk sales

- Added three road enemies: **Ironroot Colossus**, **Mirror Husk** and **Nullweave Stalker**. Each region now has six ordinary opponents.
- Wandering Wraith, Ironroot Colossus and Mirror Husk are weak to magic and resist physical damage. Ash Marauder, Nullweave Stalker and each region’s native opponent are weak to physical damage and resist magic. Vulnerability adds **50% damage** and resistance reduces it by **25%**. The enemy wheel, combat screen and Bestiary show each matchup. Burn and summoned-companion damage count as magic.
- **Bulk sell** in Inventory or Equipment lets you select weapons and relics together. Review the items, relic rarities, equipped gear and total gold, then edit, cancel or confirm the whole sale.

## Version 16 · Damage visible during combat

- **You dealt** and **You took** now appear side by side above the fight buttons, alongside enemy HP and your HP. The numbers show actual health lost, including zero on a miss or a fully blocked hit.
- The latest exchange stays visible until your next move and survives a reload. Victory and defeat popups also show the final exchange.

## Version 17 · Global leaderboard and starting weapon mastery

- Inducted characters are visible to players on other phones and computers. Each public entry shows name, race, level, victories and score. Inducting the same character again updates its entry. Older device-only snapshots can be shared with **Publish this snapshot**.
- Armed characters now roll **1–15 mastery** immediately after choosing their starting weapon. The wheel uses the weapon’s name, such as **Ash bow mastery**. Unarmed characters roll Fist mastery, and existing characters keep their saved mastery.

## Version 18 · Steeper enemy scaling

- Difficulty now rises on adventure spins **3, 12, 27, 48** and beyond. The first increase previously came at spin 8. Enemies with more base health gain more HP per tier, and heavy attacks gain more damage than ordinary attacks.
- At 32 adventure spins, a first-region road enemy now has **22 HP**, up from 16. Its scaling bonus is **+3** on regular attacks and **+5** on heavy attacks, up from +2 on both.

## Version 19 · Champion portraits and smarter weapon rewards

- Inducting a final-boss victor generates a public profile portrait using painted race artwork, power symbols and the equipped weapon. An already-ranked winner can gain or refresh its portrait with **Publish updated ranking**.
- An armory reward now waits for its mastery roll before comparing total Attack. A weapon equips automatically only if it gives **strictly higher Attack**. Tied or weaker weapons stay in Inventory with their mastery and can still be equipped manually.

## Version 21 · Final boss rematches and combat difficulty

- Continue after victory to face the Sovereign again after 10 completed fights, then 15, then every 20. Wins and losses against other enemies count. Claim your prizes, then the next road or enemy wheel guarantees the rematch. Prestige resets the cycle.
- Choose Easy, Hard or Brutal in Settings between fights. Hard is the default. Easy uses the previous scaling. Brutal grants the largest increases to enemy health and damage as adventure spins accumulate.

## 1.0.0 · Playable campaign milestone
- Added the three-region Ashen Chronicle, custom creation, branching wheel encounters, tactical combat, crafting, trade, relics, character training and prestige.
- Added illustrated desktop and touch layouts, synthesized sound, configurable motion and independent volume controls.
- Added three autosave slots, recovery, portable JSON saves and a token-authenticated single-process sync server with conflict detection.
- Added a production offline cache, Windows launcher and automated engine and browser tests.
- Corrected the wheel ornament's hit area after browser testing identified it intercepting the spin button.
