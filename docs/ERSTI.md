# Ersti Simulator

Open **Life** with **U** and choose **Ersti Simulator**. Start a first morning at the Forschungszentrum terminus. This chapter is untimed. The two classmates and their conversation are fictional. The lift and the station transfers are game shortcuts, so use NavigaTUM for actual directions.

1. Walk with WASD, turn by dragging and follow the compass and floating gold markers. Head to **exit A**. Press **E** to reach the lower end of the surface staircase. Walk up to the plaza.
2. Follow the markers across to MW. Use the open bay on the right, turn towards the blue **MW 2001** sign inside and press **E** for the lift.
3. Walk down the right aisle in the Rudolf-Diesel-Hörsaal. Turn left at the front. Press **E** at the reserved seat. After a short look towards the board, choose where to meet your friends.
4. You start back by the lift. Walk to the student council board along Faculty Street or head back out to the MW courtyard. Find Mina and Theo to earn a downloadable PNG souvenir. Your classmates stay until your next transfer, so you can also take a photo.

Click the compass or reopen the chapter to pause, continue or restart. Travelling elsewhere puts it away. The next visit can restore the most recent checkpoint. Progress stays in this browser under `garching.ersti.1` when local storage is available and in memory otherwise. The ticket is generated on your device.

For a collision test, run `node tools/check/ersti.mjs` from the repository root. This checks the marker route, both meeting spots, both speeds and three update rates using the production world and the separate platform and lecture hall collision models.
