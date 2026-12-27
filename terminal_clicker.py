import os        
import time        
import json   
import random    
import msvcrt

def save(data):
    "game save"
    with open("save.json", "w", encoding="utf-8") as f:
        json.dump(data, f)
    return ""

answer = input("Start game?(y/n): ").strip().lower()
#initialization
tick_rate = 1
PRICE_STEP = 0.2
MIN_POPSICLE_PRICE = 0.2
MIN_DEMAND = 0.01
MAX_DEMAND = 1.0
MACHINE_BASE_PRICE = 40
MACHINE_PRICE_INCREASE = 1.2
DEFAULT = {"money": 0, "popsicles": 0, "wood": 10, "sugar": 20, "demand": 0.3, "popsicle_price": 3, "machines" : 0}

if os.path.exists("save.json"):
    try:
        with open("save.json", "r", encoding="utf-8") as f:
            data = json.load(f)
    except (json.JSONDecodeError, OSError):
        data = {}
else:
    data = {}

for key, value in DEFAULT.items():
    data.setdefault(key, value)

data["demand"] = min(MAX_DEMAND, max(MIN_DEMAND, float(data["demand"])))
data["popsicle_price"] = max(MIN_POPSICLE_PRICE, round(float(data["popsicle_price"]), 2))
data["popsicles"] = int(data["popsicles"])

if answer == "y":
    one_held = False
    two_held = False
    three_held = False
    four_held = False
    five_held = False
    space_held = False
    save_count = 0
    last_tick = time.time()
    base_popsicle_price = data["popsicle_price"]
    base_demand = data["demand"]
    log_price = 15
    sugar_cane_price = 10
    warning = ""
    log_variation = 5
    sugar_cane_variation = 4
    log_min_max = ((log_price - log_variation),(log_price + log_variation))
    sugar_cane_min_max = ((sugar_cane_price - sugar_cane_variation),(sugar_cane_price + sugar_cane_variation))
    def change_popsicle_price(amount):
        data["popsicle_price"] = max(
            MIN_POPSICLE_PRICE,
            round(data["popsicle_price"] + amount, 2),
        )
        price_steps = round(
            (base_popsicle_price - data["popsicle_price"]) / PRICE_STEP
        )
        demand = base_demand * (1.1 ** price_steps)
        data["demand"] = round(min(MAX_DEMAND, max(MIN_DEMAND, demand)), 4)

    def machine_price(amount, base_price, price_increase):
        if amount > 0:
            return base_price * (price_increase**amount)
        elif amount == 0:
            return base_price
        else: 
            warning = "Error in machine price"

    def draw():
        os.system("cls")
        print("press SPACE to make a popsicle")
        print("Money:", data["money"],"$", "Popsicles:", data["popsicles"])
        print("Popsicle price:", data["popsicle_price"], "$")
        print("Demand: ", data["demand"]*100, "%")
        print("Wood:", data["wood"], "Sugar:", data["sugar"])
        print("Popsicle machines:", data["machines"],"(",data["machines"], "/s)")
        print("1: log (25 wood) ", log_price, "$")
        print("2: sugar cane (25 sugar) ", sugar_cane_price, "$")
        print("3: lower popsicle price ($0.20), increase demand")
        print("4: raise popsicle price ($0.20), decrease demand")
        print("5: buy a popsicle machine (1 popsicle/s)", machine_price(data["machines"],MACHINE_BASE_PRICE, MACHINE_PRICE_INCREASE ), "$")
        print(warning)
    draw()
    while True:
        

        if msvcrt.kbhit():
            key = msvcrt.getch()
            if key == b" ":
                if not space_held:
                    if data["wood"] >= 1 and data["sugar"] >= 2:
                        data["popsicles"] += 1
                        data["wood"] -= 1
                        data["sugar"] -= 2

                    else:
                        warning = "Not enough resources to make a popsicle!"

                space_held = True
            elif key == b"1":
                if not one_held:
                    if data["money"] >= log_price:
                        data["money"] = data["money"] - log_price
                        data["wood"] += 25
                    else:
                        warning = "not enough money!"
                one_held = True
            elif key == b"2":
                if not two_held:
                    if data["money"] >= sugar_cane_price:
                        data["money"] = data["money"] - sugar_cane_price
                        data["sugar"] += 25
                    else:
                        warning = "not enough money!"
                two_held = True
            elif key == b"3":
                if not three_held:
                    change_popsicle_price(-PRICE_STEP)
                three_held = True

            elif key == b"4":
                if not four_held:
                    change_popsicle_price(PRICE_STEP)

                four_held = True       

            elif key == b"5":
                if not five_held:
                    if data["money"] >= machine_price(data["machines"],MACHINE_BASE_PRICE, MACHINE_PRICE_INCREASE):
                        data["money"] -= machine_price(data["machines"],MACHINE_BASE_PRICE, MACHINE_PRICE_INCREASE)
                        data["machines"] += 1
                    else:
                        warning = "not enough money!"

                five_held = True

            elif key in (b"q", b"\x1b"):
                break
            draw()
        else:
            space_held = False
            one_held = False
            two_held = False
            three_held = False
            four_held = False
            five_held = False
        if time.time() - last_tick >= tick_rate:
            save_count += 1
            if data["machines"] >= 1:
                for i in range(1 ,data["machines"]):
                    if data["wood"] >= 1 and data["sugar"] >= 2:
                        data["popsicles"] += 1
                        data["wood"] -= 1
                        data["sugar"] -= 2
            warning = ""
            last_tick += tick_rate
            multiplier = random.randint(1, 3)
            wanted = multiplier * data["demand"]
            whole_wanted = int(wanted)
            fractional_wanted = wanted - whole_wanted
            popsicles_sold = whole_wanted
            if random.random() < fractional_wanted:
                popsicles_sold += 1
            popsicles_sold = min(data["popsicles"], popsicles_sold)
            data["popsicles"] -= popsicles_sold
            data["money"] = round(data["money"] + popsicles_sold * data["popsicle_price"], 2)
            target_chance = 0
            random_chance =  random.randint(-1, 1)#33% chance that prices change

            if target_chance == random_chance:
                #log prices:
                log_price = log_price + random.randint(-5, 5)
                if log_price > log_min_max[1]:
                    log_price = log_min_max[1]
                elif log_price < log_min_max[0]:
                    log_price = log_min_max[0]
                    
                #sugar cane prices:
                sugar_cane_price = sugar_cane_price + random.randint(-4, 4)
                if sugar_cane_price > sugar_cane_min_max[1]:
                    sugar_cane_price = sugar_cane_min_max[1]
                elif sugar_cane_price < sugar_cane_min_max[0]:
                    sugar_cane_price = sugar_cane_min_max[0]
            draw()
            if save_count == 10:
                save(data)
                warning = "game autosaved"
                save_count = 0

        time.sleep(0.02)
    save(data)




