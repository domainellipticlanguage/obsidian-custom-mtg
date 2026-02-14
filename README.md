# obsidian-custom-mtg

We are here to make an obisidan plugin for rendering magic cards.

The idea is to use the text format like.

```mtg
Najeela, the Blade-Blossom {2}{R}
Legendary Creature — Human Warrior
Whenever a Warrior attacks, you may have its controller create a 1/1 white Warrior creature token that's tapped and attacking.
{W}{U}{B}{R}{G}: Untap all attacking creatures. They gain trample, lifelink, and haste until end of turn. After this phase, there is an additional combat phase. Activate only during combat.
3/2
```

We are going to use the mtg-crucible npm package for rendering the card. It is not on npm yet though, it lives locally at /Users/nathandunn/Projects/mtg-crucible

So I think it should be a straightforward plugin.
