import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { dateKey, emptyKitchen, formatNumber, id, shoppingList, weekDates, type Ingredient, type Kitchen, type Meal, type Recipe, type StockItem, type Unit, units } from './domain';
import { blankIngredient, Button, Card, Field, IngredientFields, ingredientInput, Notice, readIngredient, Servings, styles as ui, type IngredientInput, color } from './ui';

type Tab = 'Recettes' | 'Maison' | 'Semaine' | 'Courses';
const tabs: Tab[] = ['Recettes', 'Maison', 'Semaine', 'Courses'];
const storageKey = 'a-table-drive-v1';

export default function App() {
  const [kitchen, setKitchen] = useState<Kitchen>(emptyKitchen);
  const [tab, setTab] = useState<Tab>('Semaine');
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => { AsyncStorage.getItem(storageKey).then(value => { if (value) { try { setKitchen({ ...emptyKitchen, ...JSON.parse(value) }); } catch { setNotice('Les données enregistrées n’ont pas pu être lues.'); } } }).finally(() => setLoaded(true)); }, []);
  useEffect(() => { if (loaded) void AsyncStorage.setItem(storageKey, JSON.stringify(kitchen)); }, [kitchen, loaded]);
  const update = (change: (current: Kitchen) => Kitchen) => setKitchen(current => change(current));
  const list = useMemo(() => shoppingList(kitchen.meals, kitchen.recipes, kitchen.stock), [kitchen]);

  return <View style={styles.app}><StatusBar style="dark" />
    <View style={styles.header}><Text style={styles.brand}>à table</Text><Text style={ui.muted}>Tes repas, tes courses, en un seul endroit</Text></View>
    <View style={styles.nav}>{tabs.map(item => <Button key={item} label={item} selected={tab === item} variant={tab === item ? 'primary' : 'outline'} onPress={() => setTab(item)} />)}</View>
    <ScrollView contentContainerStyle={styles.content}>
      {notice ? <Notice>{notice}</Notice> : null}
      {!loaded ? <Text style={ui.muted}>Chargement…</Text> : tab === 'Recettes' ? <Recipes kitchen={kitchen} update={update} /> : tab === 'Maison' ? <HomeStock kitchen={kitchen} update={update} /> : tab === 'Semaine' ? <Week kitchen={kitchen} update={update} /> : <Shopping kitchen={kitchen} update={update} list={list} />}
    </ScrollView>
  </View>;
}

function Recipes({ kitchen, update }: { kitchen: Kitchen; update: (fn: (value: Kitchen) => Kitchen) => void }) {
  const [title, setTitle] = useState(''); const [servings, setServings] = useState(2); const [ingredients, setIngredients] = useState<IngredientInput[]>([{ ...blankIngredient }]); const [steps, setSteps] = useState(''); const [chat, setChat] = useState(''); const [mode, setMode] = useState<'manual' | 'chat' | null>(null); const [selected, setSelected] = useState<Record<string, number>>({});
  const save = () => { const clean = ingredients.map(readIngredient).filter((value): value is Ingredient => Boolean(value)); if (!title.trim() || !clean.length) return Alert.alert('Recette incomplète', 'Ajoute un nom et au moins un ingrédient avec sa quantité.'); const recipe: Recipe = { id: id(), title: title.trim(), servings, ingredients: clean, steps: steps.split('\n').map(s => s.trim()).filter(Boolean) }; update(value => ({ ...value, recipes: [...value.recipes, recipe] })); setTitle(''); setIngredients([{ ...blankIngredient }]); setSteps(''); setMode(null); };
  const draftFromChat = () => { const lines = chat.split('\n').map(s => s.trim()).filter(Boolean); if (!lines.length) return; setTitle(lines[0].replace(/^recette\s*[:\-]?\s*/i, '')); const parsed: IngredientInput[] = []; for (const line of lines.slice(1)) { const match = line.match(/^([\d.,]+)\s*(g|kg|ml|cl|l|pièce|c\. à café|c\. à soupe|pincée)?\s+(.+)$/i); if (match) parsed.push({ name: match[3], quantity: match[1].replace('.', ','), unit: (match[2] || 'g') as Unit }); } if (!parsed.length) { setMode('manual'); return Alert.alert('À compléter', 'Je n’ai pas repéré les ingrédients. Tu peux les saisir dans le formulaire.'); } setIngredients(parsed); setSteps(lines.slice(1).filter(s => !/^([\d.,]+)\s*(g|kg|ml|cl|l|pièce|c\. à café|c\. à soupe|pincée)?\s+.+$/i.test(s)).join('\n')); setMode('manual'); setChat(''); };
  return <View style={ui.stack}><View style={ui.split}><Text style={ui.title}>Recettes</Text><Button label="＋ Nouvelle recette" variant="primary" onPress={() => setMode(mode ? null : 'manual')} /></View>
    {mode && <Card><Text style={ui.subtitle}>{mode === 'chat' ? 'Décrire une recette' : 'Créer une recette'}</Text>
      {mode === 'chat' ? <><Field label="Écris le nom, les ingrédients et les étapes" value={chat} onChangeText={setChat} multiline placeholder={'Pâtes aux légumes\n200 g pâtes\n1 courgette\nFaire cuire…'} /><Button label="Préparer la fiche recette" onPress={draftFromChat} variant="primary" /></> : <>
        <Field label="Nom de la recette" value={title} onChangeText={setTitle} placeholder="Ex. Curry de légumes" />
        <Servings label="Quantités de référence pour" value={servings} onChange={setServings} />
        <Text style={ui.label}>Ingrédients et quantités pour {servings} personnes</Text>
        {ingredients.map((item, index) => <View key={index}><IngredientFields value={item} index={index} onChange={next => setIngredients(current => current.map((x, i) => i === index ? next : x))} />{ingredients.length > 1 && <Button label="Retirer cet ingrédient" variant="danger" onPress={() => setIngredients(current => current.filter((_, i) => i !== index))} />}</View>)}
        <Button label="＋ Ajouter un ingrédient" onPress={() => setIngredients(current => [...current, { ...blankIngredient }])} />
        <Field label="Étapes (une par ligne)" value={steps} onChangeText={setSteps} multiline placeholder="Préparer les légumes…" />
        <View style={ui.row}><Button label="Enregistrer la recette" variant="primary" onPress={save} /><Button label="Annuler" onPress={() => setMode(null)} /></View>
      </>}
    </Card>}
    {mode !== 'chat' && !mode && <Button label="✦ Créer avec le chat" onPress={() => setMode('chat')} />}
    {kitchen.recipes.map(recipe => { const count = selected[recipe.id] ?? recipe.servings; return <Card key={recipe.id}><View style={ui.split}><Text style={ui.subtitle}>{recipe.title}</Text><Button label="Supprimer" variant="danger" onPress={() => Alert.alert('Supprimer cette recette ?', recipe.title, [{ text: 'Annuler' }, { text: 'Supprimer', style: 'destructive', onPress: () => update(value => ({ ...value, recipes: value.recipes.filter(x => x.id !== recipe.id), meals: value.meals.filter(x => x.recipeId !== recipe.id) })) }])} /></View><Servings value={count} onChange={value => setSelected(current => ({ ...current, [recipe.id]: value }))} /><Text style={ui.muted}>Ingrédients pour {count} personnes</Text>{recipe.ingredients.map((item, i) => <Text style={ui.text} key={i}>• {item.name} · {formatNumber(item.quantity * count / recipe.servings)} {item.unit}</Text>)}{recipe.steps.map((step, i) => <Text style={ui.muted} key={i}>{i + 1}. {step}</Text>)}</Card>; })}
  </View>;
}

function HomeStock({ kitchen, update }: { kitchen: Kitchen; update: (fn: (value: Kitchen) => Kitchen) => void }) {
 const [item, setItem] = useState<IngredientInput>({ ...blankIngredient }); const [drive, setDrive] = useState(kitchen.drive.url);
 const add = () => { const clean = readIngredient(item); if (!clean) return; const stock: StockItem = { ...clean, id: id() }; update(value => ({ ...value, stock: [...value.stock, stock] })); setItem({ ...blankIngredient }); };
 return <View style={ui.stack}><Text style={ui.title}>À la maison</Text><Card><Text style={ui.subtitle}>Ajouter un ingrédient</Text><IngredientFields value={item} onChange={setItem} /><Button label="Ajouter au stock" variant="primary" onPress={add} /></Card><Text style={ui.subtitle}>Mon stock</Text>{kitchen.stock.length === 0 && <Text style={ui.muted}>Ajoute ce que tu as dans tes placards et ton réfrigérateur.</Text>}{kitchen.stock.map(stock => <Card key={stock.id}><View style={ui.split}><Text style={ui.text}>{stock.name} · {formatNumber(stock.quantity)} {stock.unit}</Text><Button label="Retirer" variant="danger" onPress={() => update(value => ({ ...value, stock: value.stock.filter(x => x.id !== stock.id) }))} /></View></Card>)}<Card><Text style={ui.subtitle}>Mon Drive favori</Text><Field label="Lien de mon Leclerc Drive" value={drive} onChangeText={setDrive} placeholder="https://fd…-courses.leclercdrive.fr/…" autoCapitalize="none" keyboardType="url" /><Button label="Enregistrer le Drive" variant="primary" onPress={() => { update(value => ({ ...value, drive: { name: 'Mon Leclerc Drive', url: drive.trim() } })); }} /><Notice>Le lien est mémorisé pour retrouver ton magasin. Le remplissage du panier sera connecté après validation du parcours sur ton Drive.</Notice></Card></View>;
}

function Week({ kitchen, update }: { kitchen: Kitchen; update: (fn: (value: Kitchen) => Kitchen) => void }) {
 const [offset, setOffset] = useState(0); const dates = weekDates(offset); const recipes = kitchen.recipes;
 return <View style={ui.stack}><View style={ui.split}><Text style={ui.title}>Cette semaine</Text><View style={ui.row}><Button label="‹" onPress={() => setOffset(offset - 1)} /><Button label="›" onPress={() => setOffset(offset + 1)} /></View></View><Text style={ui.muted}>{offset === 0 ? 'Planifie tes repas et la liste de courses se calcule automatiquement.' : offset < 0 ? 'Semaine précédente' : 'Semaine suivante'}</Text>{dates.map((date, index) => { const key = dateKey(date); return <Card key={key}><Text style={ui.subtitle}>{date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>{(['Midi', 'Soir'] as const).map(slot => { const meals = kitchen.meals.filter(m => m.date === key && m.slot === slot); return <View key={slot} style={ui.stack}><Text style={ui.label}>{slot}</Text>{meals.map(meal => <MealRow key={meal.id} meal={meal} kitchen={kitchen} update={update} />)}<View style={ui.row}><RecipePicker recipes={recipes} onAdd={recipe => update(value => ({ ...value, meals: [...value.meals, { id: id(), date: key, slot, recipeId: recipe.id, servings: recipe.servings }] }))} /></View></View>; })}</Card>; })}</View>;
}
function RecipePicker({ recipes, onAdd }: { recipes: Recipe[]; onAdd: (recipe: Recipe) => void }) { const [open, setOpen] = useState(false); return <View>{<Button label={recipes.length ? '＋ Ajouter une recette' : 'Crée d’abord une recette'} onPress={() => setOpen(!open)} disabled={!recipes.length} />}{open && recipes.map(r => <Button key={r.id} label={r.title} onPress={() => { onAdd(r); setOpen(false); }} />)}</View>; }
function MealRow({ meal, kitchen, update }: { meal: Meal; kitchen: Kitchen; update: (fn: (value: Kitchen) => Kitchen) => void }) { const recipe = kitchen.recipes.find(r => r.id === meal.recipeId); if (!recipe) return null; return <View style={[ui.split, ui.line]}><Text style={ui.text}>{recipe.title} · {meal.servings} pers.</Text><View style={ui.row}><Button label="−" onPress={() => update(value => ({ ...value, meals: value.meals.map(m => m.id === meal.id ? { ...m, servings: Math.max(1, m.servings - 1) } : m) }))} /><Button label="+" onPress={() => update(value => ({ ...value, meals: value.meals.map(m => m.id === meal.id ? { ...m, servings: Math.min(99, m.servings + 1) } : m) }))} /><Button label="×" variant="danger" onPress={() => update(value => ({ ...value, meals: value.meals.filter(m => m.id !== meal.id) }))} /></View></View>; }

function Shopping({ kitchen, update, list }: { kitchen: Kitchen; update: (fn: (value: Kitchen) => Kitchen) => void; list: ReturnType<typeof shoppingList> }) { const missing = list.filter(x => x.quantity > 0); return <View style={ui.stack}><Text style={ui.title}>À acheter</Text><Card><Text style={ui.subtitle}>{missing.length} ingrédient{missing.length > 1 ? 's' : ''} à prévoir</Text><Text style={ui.muted}>Les quantités tiennent compte de tes repas et de ton stock maison.</Text></Card>{list.map(line => <Card key={line.key}><View style={ui.split}><View><Text style={ui.text}>{line.name}</Text><Text style={ui.muted}>{line.quantity > 0 ? `${formatNumber(line.quantity)} ${line.unit} à acheter` : 'Tu en as assez à la maison'}</Text></View><Button label={line.quantity > 0 ? '✓ Acheté' : 'OK'} selected={line.quantity === 0} onPress={() => { if (line.quantity > 0) { const item = { id: id(), name: line.name, quantity: line.quantity, unit: line.unit }; update(value => ({ ...value, stock: [...value.stock, item] })); } }} /></View></Card>)}<DriveLink drive={kitchen.drive} /></View>; }
function DriveLink({ drive }: { drive: Kitchen['drive'] }) { return <Card><Text style={ui.subtitle}>Mon Drive favori</Text><Text style={ui.muted}>{drive.url || 'Ajoute ton lien dans l’onglet À la maison.'}</Text><Notice>Cette version prépare la liste de courses. L’ajout automatique au panier Leclerc dépend encore du test de connexion et du magasin favori.</Notice></Card>; }

const styles = StyleSheet.create({ app: { flex: 1, backgroundColor: color.canvas }, header: { paddingHorizontal: 22, paddingTop: 22, paddingBottom: 12 }, brand: { color: color.green, fontFamily: 'Georgia', fontWeight: '700', fontSize: 30 }, nav: { paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, content: { padding: 18, paddingBottom: 48, gap: 16, maxWidth: 850, width: '100%', alignSelf: 'center' } });
