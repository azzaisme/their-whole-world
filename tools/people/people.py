"""Who the bake makes: one figure per person per age, ids `p<person>-<age>`.

Person 0 is the first parent; each person's child is the next person, and the cast repeats
after four. Colours match src/cast.js (the game retints top, bottom and hair at run time, so
these only set the bake's defaults). The macro sliders run in years; a small child is the
child shape warped younger (shorter legs, a bigger head), as the pack has no baby targets.
"""

AGES = {
    # years, and the warp toward younger proportions
    'toddler': (2.5, dict(legs=0.72, head=1.22)),
    'small': (4.5, dict(legs=0.8, head=1.14)),
    'school': (6.5, dict(legs=0.87, head=1.08)),
    'bike': (8, dict(legs=0.92, head=1.04)),
    'teen': (15, {}),
    'adult': (30, {}),
}
OLD = 74  # the adult's age morph: the parent at the hospital

PERSONS = [
    # 0: the first parent. Sage cardigan, a bun.
    dict(gender=0.0, ethnic=(0.05, 0.05, 0.9), body='female_generic', skin='young_caucasian_female', outfit='male_casualsuit05',
         shoes='shoes02', hair='rehmanpolanski_hair_bun_brown', hairColor=(0.24, 0.16, 0.11), eyebrows='eyebrow010',
         eyelashes='eyelashes02', eyes='brown', top=(0.42, 0.5, 0.42), bottom=(0.3, 0.28, 0.32)),
    # 1: their child. Teal striped jumper, the yellow scarf, a tuft.
    dict(gender=1.0, ethnic=(0.05, 0.05, 0.9), body='male_generic', skin='young_caucasian_male', outfit='male_casualsuit03',
         shoes='shoes05', hair='short02', hairColor=(0.36, 0.22, 0.12), eyebrows='eyebrow001', eyelashes='eyelashes01',
         eyes='bluegreen', top=(0.3, 0.55, 0.62), bottom=(0.28, 0.3, 0.4)),
    # 2: the grandchild. Coral top, a bob.
    dict(gender=0.0, ethnic=(0.15, 0.6, 0.25), race='asian', body='female_generic', skin='young_asian_female', outfit='male_casualsuit06',
         shoes='shoes04', hair='toigo_blunt_bob', hairColor=(0.16, 0.11, 0.09), eyebrows='eyebrow006', eyelashes='eyelashes02',
         eyes='darkbrown', top=(0.86, 0.5, 0.42), bottom=(0.35, 0.3, 0.3)),
    # 3: the great-grandchild. Lilac cardigan, cropped hair.
    dict(gender=1.0, ethnic=(0.2, 0.5, 0.3), race='asian', body='male_generic', skin='young_asian_male', outfit='male_casualsuit05',
         shoes='shoes01', hair='short04', hairColor=(0.3, 0.18, 0.1), eyebrows='eyebrow002', eyelashes='eyelashes01',
         eyes='brown', top=(0.55, 0.45, 0.72), bottom=(0.3, 0.3, 0.34)),
]

PEOPLE = {}
for i, person in enumerate(PERSONS):
    for age, (years, warp) in AGES.items():
        spec = dict(person, age=years, warp=warp)
        if age == 'adult':
            spec['old'] = OLD
            spec['pregnant'] = 1.0  # the hospital, when this person is the one in labour
        PEOPLE[f'p{i}-{age}'] = spec

# Newborns, one per person: a one-year-old warped younger (the pack's youngest targets),
# bare under the swaddle, no hair, with a grip morph for the hand that holds a finger.
for i, person in enumerate(PERSONS):
    PEOPLE[f'p{i}-baby'] = dict(person, age=1, warp=dict(legs=0.6, head=1.3), outfit=None, shoes=None, hair=None,
                                eyebrows=None, weight=0.9, muscle=0.2, curl=(14, 20, 14), thumbCurl=8, grip=(55, 65, 45, 30))

# The child's partner (the father variant of the hospital): a gown, dark hair.
PEOPLE['partner'] = dict(gender=0.0, age=30, ethnic=(0.85, 0.05, 0.1), race='african', body='female_generic', skin='young_african_female',
                         outfit='male_casualsuit06', shoes='shoes02', hair='bob02', hairColor=(0.2, 0.13, 0.1), eyebrows='eyebrow009',
                         eyelashes='eyelashes02', eyes='darkbrown', top=(0.72, 0.66, 0.84), bottom=(0.62, 0.74, 0.8), pregnant=1.0)
# Friends at the park (chapter 5): school age.
for i, (g, eth, race, skin, hair, top) in enumerate([
        (0.0, (0.05, 0.05, 0.9), 'caucasian', 'young_caucasian_female', 'ponytail01', (0.9, 0.55, 0.45)),
        (1.0, (0.8, 0.1, 0.1), 'african', 'young_african_male', 'short01', (0.45, 0.6, 0.85)),
        (1.0, (0.1, 0.7, 0.2), 'asian', 'young_asian_male', 'short03', (0.95, 0.78, 0.35))]):
    PEOPLE[f'friend-{i}'] = dict(gender=g, age=7, warp=AGES['school'][1], ethnic=eth, race=race, body='female_generic' if g < 0.5 else 'male_generic',
                                 skin=skin, outfit='male_casualsuit06', shoes='shoes05', hair=hair, hairColor=(0.3, 0.2, 0.12),
                                 eyebrows='eyebrow001', eyelashes='eyelashes01', eyes='brown', top=top, bottom=(0.3, 0.32, 0.4))
