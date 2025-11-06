import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  FlatList,
  Alert,
  Modal,
  ScrollView,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

const STORAGE_KEY = "@estoques_app_v1";

function generateId(prefix = "") {
  return `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 999).toString(36)}`;
}

/* ------------------------
   Screens
   ------------------------ */

function EstoquesScreen({ navigation }) {
  const [estoques, setEstoques] = useState([]);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) setEstoques(JSON.parse(raw));
    })();
  }, []);

  async function save(colecao) {
    setEstoques(colecao);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(colecao));
  }

  function addEstoque() {
    if (!newName.trim()) return Alert.alert("Erro", "Informe um nome para o estoque.");
    const novo = {
      id: generateId("e_"),
      name: newName.trim(),
      sections: [],
    };
    const updated = [novo, ...estoques];
    save(updated);
    setNewName("");
  }

  function removeEstoque(id) {
    Alert.alert("Confirmar", "Remover este estoque?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: () => save(estoques.filter((s) => s.id !== id)),
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Meus Estoques</Text>
      </View>

      <View style={styles.card}>
        <TextInput
          placeholder="Nome do novo estoque (ex: Estoque 1)"
          value={newName}
          onChangeText={setNewName}
          style={styles.input}
        />
        <TouchableOpacity style={styles.primaryBtn} onPress={addEstoque}>
          <Ionicons name="add-circle-outline" size={18} color="#fff" />
          <Text style={styles.primaryBtnText}>Criar Estoque</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={estoques}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <View style={styles.listRow}>
            <TouchableOpacity
              style={{ flex: 1 }}
              onPress={() => navigation.navigate("Sections", { estoqueId: item.id })}
            >
              <Text style={styles.listTitle}>{item.name}</Text>
              <Text style={styles.listSubtitle}>{item.sections.length} seção(ões)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => navigation.navigate("Sections", { estoqueId: item.id })}
            >
              <Ionicons name="chevron-forward" size={22} color="#0f172a" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => removeEstoque(item.id)}>
              <Ionicons name="trash-outline" size={20} color="#ef4444" />
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={() => (
          <View style={{ padding: 16 }}>
            <Text style={{ color: "#666" }}>Nenhum estoque ainda — crie um para começar.</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

function SectionsScreen({ route, navigation }) {
  const { estoqueId } = route.params;
  const [estoque, setEstoque] = useState(null);
  const [allData, setAllData] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [sectionName, setSectionName] = useState("");

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      setAllData(parsed);
      const e = parsed.find((x) => x.id === estoqueId) || null;
      setEstoque(e);
      navigation.setOptions({ title: e ? e.name : "Seções" });
    })();
  }, [route.params]);

  async function persist(newAll) {
    setAllData(newAll);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newAll));
    const e = newAll.find((x) => x.id === estoqueId);
    setEstoque(e);
  }

  function addSection() {
    if (!sectionName.trim()) return Alert.alert("Erro", "Informe um nome para a seção.");
    const newSection = { id: generateId("s_"), name: sectionName.trim(), items: [] };
    const updated = allData.map((e) => (e.id === estoqueId ? { ...e, sections: [newSection, ...e.sections] } : e));
    persist(updated);
    setSectionName("");
    setModalVisible(false);
  }

  function removeSection(sectionId) {
    Alert.alert("Confirmar", "Remover esta seção e todos os itens?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: () => {
          const updated = allData.map((e) =>
            e.id === estoqueId ? { ...e, sections: e.sections.filter((s) => s.id !== sectionId) } : e
          );
          persist(updated);
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerSmall}>
        <Text style={styles.headerTitleSmall}>{estoque ? estoque.name : "Seções"}</Text>
        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={async () => {
            const raw = await AsyncStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            const data = parsed.find((x) => x.id === estoqueId);
            if (!data) return Alert.alert("Erro", "Estoque não encontrado.");
            navigation.navigate("ExportPDF", { estoque: data });
          }}
        >
          <Ionicons name="download-outline" size={18} color="#0369a1" />
          <Text style={{ color: "#0369a1", marginLeft: 8 }}>Exportar PDF</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.contentCard}>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => setModalVisible(true)}>
          <Ionicons name="add-outline" size={18} color="#fff" />
          <Text style={styles.primaryBtnText}>Nova Seção</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={estoque ? estoque.sections : []}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <View style={styles.sectionRow}>
            <TouchableOpacity
              style={{ flex: 1 }}
              onPress={() => navigation.navigate("Items", { estoqueId, sectionId: item.id })}
            >
              <Text style={styles.listTitle}>{item.name}</Text>
              <Text style={styles.listSubtitle}>{item.items.length} item(s)</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate("Items", { estoqueId, sectionId: item.id })} style={styles.iconBtn}>
              <Ionicons name="chevron-forward" size={22} color="#0f172a" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => removeSection(item.id)} style={styles.iconBtn}>
              <Ionicons name="trash-outline" size={20} color="#ef4444" />
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={() => (
          <View style={{ padding: 16 }}>
            <Text style={{ color: "#666" }}>Nenhuma seção — crie uma para começar.</Text>
          </View>
        )}
      />

      {/* Modal para criar seção */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <Text style={{ fontWeight: "700", marginBottom: 8 }}>Criar nova seção</Text>
            <TextInput placeholder="Nome da seção" value={sectionName} onChangeText={setSectionName} style={styles.input} />
            <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
              <TouchableOpacity style={styles.ghostBtn} onPress={() => setModalVisible(false)}>
                <Text>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryBtnSmall} onPress={addSection}>
                <Text style={{ color: "#fff" }}>Criar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function ItemsScreen({ route, navigation }) {
  const { estoqueId, sectionId } = route.params;
  const [allData, setAllData] = useState([]);
  const [section, setSection] = useState(null);
  const [estoque, setEstoque] = useState(null);
  const [search, setSearch] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // form fields
  const [name, setName] = useState("");
  const [ident, setIdent] = useState("");
  const [desc, setDesc] = useState("");
  const [price, setPrice] = useState("");

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      setAllData(parsed);
      const e = parsed.find((x) => x.id === estoqueId);
      setEstoque(e);
      const s = e ? e.sections.find((x) => x.id === sectionId) : null;
      setSection(s);
      navigation.setOptions({ title: s ? s.name : "Itens" });
    })();
  }, [route.params]);

  async function persist(newAll) {
    setAllData(newAll);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newAll));
    const e = newAll.find((x) => x.id === estoqueId);
    setEstoque(e);
    const s = e ? e.sections.find((x) => x.id === sectionId) : null;
    setSection(s);
  }

  function openAdd() {
    setEditingItem(null);
    setName("");
    setIdent("");
    setDesc("");
    setPrice("");
    setModalVisible(true);
  }

  function openEdit(item) {
    setEditingItem(item);
    setName(item.name);
    setIdent(item.ident);
    setDesc(item.desc);
    setPrice(String(item.price));
    setModalVisible(true);
  }

  function addOrUpdateItem() {
    if (!name.trim()) return Alert.alert("Erro", "Informe nome do item.");
    
    const newItem = {
      id: generateId("i_"),
      name: name.trim(),
      ident: ident.trim(),
      desc: desc.trim(),
      price: parseFloat(price || 0),
    };

    // Caso esteja editando, substitui o item
    if (editingItem) {
      const updated = allData.map((e) =>
        e.id === estoqueId
          ? {
              ...e,
              sections: e.sections.map((sec) =>
                sec.id === sectionId
                  ? {
                      ...sec,
                      items: sec.items.map((it) =>
                        it.id === editingItem.id ? { ...it, name: name.trim(), ident: ident.trim(), desc: desc.trim(), price: parseFloat(price || 0) } : it
                      ),
                    }
                  : sec
              ),
            }
          : e
      );
      persist(updated);
    } else {
      // Caso seja um item novo, insere no início da lista de itens
      const updated = allData.map((e) =>
        e.id === estoqueId
          ? {
              ...e,
              sections: e.sections.map((sec) => (sec.id === sectionId ? { ...sec, items: [newItem, ...sec.items] } : sec)),
            }
          : e
      );
      persist(updated);
    }

    setModalVisible(false);
    setName("");
    setIdent("");
    setDesc("");
    setPrice("");
  }

  function removeItem(itemId) {
    Alert.alert("Confirmar", "Remover este item?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: () => {
          const updated = allData.map((e) =>
            e.id === estoqueId ? { ...e, sections: e.sections.map((sec) => (sec.id === sectionId ? { ...sec, items: sec.items.filter((it) => it.id !== itemId) } : sec)) } : e
          );
          persist(updated);
        },
      },
    ]);
  }

  const filtered = (section ? section.items : []).filter((it) => it.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerSmall}>
        <Text style={styles.headerTitleSmall}>{section ? section.name : "Itens"}</Text>
        <TouchableOpacity style={styles.secondaryBtn} onPress={openAdd}>
          <Ionicons name="add-outline" size={18} color="#0369a1" />
          <Text style={{ color: "#0369a1", marginLeft: 8 }}>Adicionar Item</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.contentCard}>
        <TextInput placeholder="Buscar por nome..." value={search} onChangeText={setSearch} style={styles.input} />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <View style={styles.itemRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.listTitle}>{item.name}</Text>
              <Text style={styles.listSubtitle}>ID: {item.ident || "-"} • Preço: R$ {Number(item.price || 0).toFixed(2)}</Text>
              {item.desc ? <Text style={{ color: "#666", marginTop: 4 }}>{item.desc}</Text> : null}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <TouchableOpacity onPress={() => openEdit(item)} style={styles.smallIconBtn}>
                <Ionicons name="pencil-outline" size={18} color="#0369a1" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => removeItem(item.id)} style={styles.smallIconBtn}>
                <Ionicons name="trash-outline" size={18} color="#ef4444" />
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={() => (
          <View style={{ padding: 16 }}>
            <Text style={{ color: "#666" }}>Nenhum item nesta seção.</Text>
          </View>
        )}
      />

      {/* Modal para adicionar/editar item */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalWrap}>
          <View style={[styles.modalCard, { maxHeight: "90%" }]}>
            <ScrollView>
              <Text style={{ fontWeight: "700", marginBottom: 8 }}>{editingItem ? "Editar Item" : "Adicionar Item"}</Text>
              <TextInput placeholder="Nome" value={name} onChangeText={setName} style={styles.input} />
              <TextInput placeholder="ID (opcional)" value={ident} onChangeText={setIdent} style={styles.input} />
              <TextInput placeholder="Descrição" value={desc} onChangeText={setDesc} style={styles.input} />
              <TextInput placeholder="Preço (ex: 5.50)" value={price} onChangeText={setPrice} keyboardType="numeric" style={styles.input} />
              <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
                <TouchableOpacity style={styles.ghostBtn} onPress={() => setModalVisible(false)}>
                  <Text>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.primaryBtnSmall} onPress={addOrUpdateItem}>
                  <Text style={{ color: "#fff" }}>{editingItem ? "Salvar" : "Adicionar"}</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function ExportPDFScreen({ route, navigation }) {
  const { estoque } = route.params;

  async function generateAndSharePdf() {
    let html = `
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
          <style>
            body { font-family: Arial, sans-serif; padding: 18px; color: #111; }
            h1 { color: #0369a1; }
            h2 { color: #0f172a; margin-top: 14px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
            th { background: #f1f5f9; }
            .section { margin-top: 18px; }
          </style>
        </head>
        <body>
          <h1>Export — ${estoque.name}</h1>
          <p>Gerado em: ${new Date().toLocaleString()}</p>
    `;

    if (!estoque.sections.length) {
      html += "<p>Nenhuma seção neste estoque.</p>";
    } else {
      estoque.sections.forEach((sec) => {
        html += `<div class="section"><h2>${sec.name} (${sec.items.length})</h2>`;
        if (!sec.items.length) {
          html += "<p>Sem itens.</p>";
        } else {
          html += `
            <table>
              <thead>
                <tr><th>Nome</th><th>ID</th><th>Descrição</th><th>Preço</th></tr>
              </thead>
              <tbody>`;
          sec.items.forEach((it) => {
            html += `<tr>
              <td>${escapeHtml(it.name)}</td>
              <td>${escapeHtml(it.ident || "")}</td>
              <td>${escapeHtml(it.desc || "")}</td>
              <td>R$ ${Number(it.price || 0).toFixed(2)}</td>
            </tr>`;
          });
          html += `</tbody></table>`;
        }
        html += `</div>`;
      });
    }

    html += "</body></html>";

    try {
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: `Export ${estoque.name}`,
      });
    } catch (err) {
      Alert.alert("Erro", "Não foi possível gerar o PDF: " + err.message);
    }
  }

  function escapeHtml(text) {
    if (!text) return "";
    return text.replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[m]));
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Exportar PDF</Text>
      </View>

      <View style={styles.contentCard}>
        <Text style={{ fontWeight: "700", marginBottom: 8 }}>{estoque.name}</Text>
        <Text style={{ color: "#444" }}>{estoque.sections.length} seção(ões)</Text>
        <View style={{ height: 12 }} />
        <TouchableOpacity style={styles.primaryBtn} onPress={generateAndSharePdf}>
          <Ionicons name="download-outline" size={18} color="#fff" />
          <Text style={styles.primaryBtnText}>Gerar e Baixar PDF</Text>
        </TouchableOpacity>
      </View>

      <View style={{ padding: 16 }}>
        <Text style={{ color: "#666" }}>
          O PDF será gerado com as seções e itens. No emulador web o compartilhamento pode não funcionar — teste em dispositivo.
        </Text>
      </View>
    </SafeAreaView>
  );
}

/* ------------------------
   App Navigation
   ------------------------ */

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Estoques">
        <Stack.Screen name="Estoques" component={EstoquesScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Sections" component={SectionsScreen} options={{ title: "Seções" }} />
        <Stack.Screen name="Items" component={ItemsScreen} options={{ title: "Itens" }} />
        <Stack.Screen name="ExportPDF" component={ExportPDFScreen} options={{ title: "Exportar PDF" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

/* ------------------------
   Styles
   ------------------------ */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  header: { padding: 16, backgroundColor: "#0369a1", alignItems: "center" },
  headerTitle: { color: "#fff", fontSize: 18, fontWeight: "700" },
  headerSmall: { padding: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitleSmall: { fontSize: 16, fontWeight: "700", color: "#0f172a" },
  card: { padding: 16, margin: 16, backgroundColor: "#fff", borderRadius: 10, shadowColor: "#000", shadowOpacity: 0.03, elevation: 2 },
  contentCard: { paddingHorizontal: 16, paddingVertical: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#e6eef6",
    padding: 10,
    borderRadius: 8,
    backgroundColor: "#fff",
    marginBottom: 8,
  },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: "#0369a1",
    padding: 12,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnSmall: {
    marginTop: 8,
    backgroundColor: "#0369a1",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  primaryBtnText: { color: "#fff", fontWeight: "700", marginLeft: 8 },
  secondaryBtn: { flexDirection: "row", alignItems: "center", gap: 8 },
  ghostBtn: { padding: 8 },
  listRow: { backgroundColor: "#fff", padding: 12, marginVertical: 6, borderRadius: 10, flexDirection: "row", alignItems: "center" },
  listTitle: { fontWeight: "700", fontSize: 15, color: "#0f172a" },
  listSubtitle: { color: "#6b7280", marginTop: 4 },
  iconBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  sectionRow: { backgroundColor: "#fff", padding: 12, marginVertical: 6, borderRadius: 10, flexDirection: "row", alignItems: "center" },
  itemRow: { backgroundColor: "#fff", padding: 12, marginVertical: 6, borderRadius: 10, flexDirection: "row", alignItems: "center" },
  smallIconBtn: { paddingHorizontal: 8, paddingVertical: 6 },
  modalWrap: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", padding: 20 },
  modalCard: { backgroundColor: "#fff", padding: 16, borderRadius: 10 },
});
