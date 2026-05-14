import React, { useState } from "react";
import { usePigeons, useCouples, useCages } from "../hooks/useFirebaseStore";
import { firebaseActions } from "../lib/firebase-store-wrapper";
import { Pigeon } from "../lib/firebase-store";

export default function ExampleFirebaseUsage() {
  const { pigeons, loading, error, activePigeons } = usePigeons();
  const { couples } = useCouples();
  const { cages } = useCages();
  const [newPigeon, setNewPigeon] = useState({
    bague: "",
    sex: "M" as "M" | "F",
    race: "",
    birthDate: "",
  });

  const handleAddPigeon = async () => {
    try {
      await firebaseActions.addPigeon({
        ...newPigeon,
        status: "actif",
      });
      setNewPigeon({ bague: "", sex: "M", race: "", birthDate: "" });
      alert("Pigeon ajouté avec succès!");
    } catch (error) {
      alert("Erreur lors de l'ajout du pigeon");
      console.error(error);
    }
  };

  const handleDeletePigeon = async (id: string) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce pigeon?")) {
      try {
        await firebaseActions.deletePigeon(id);
        alert("Pigeon supprimé avec succès!");
      } catch (error) {
        alert("Erreur lors de la suppression du pigeon");
        console.error(error);
      }
    }
  };

  if (loading) return <div>Chargement...</div>;
  if (error) return <div>Erreur: {error}</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Gestion des Pigeons - Firebase</h1>
      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-blue-100 p-4 rounded-lg">
          <h3 className="font-semibold text-blue-800">Total Pigeons</h3>
          <p className="text-2xl font-bold text-blue-600">{pigeons.length}</p>
        </div>
        <div className="bg-green-100 p-4 rounded-lg">
          <h3 className="font-semibold text-green-800">Actifs</h3>
          <p className="text-2xl font-bold text-green-600">{activePigeons.length}</p>
        </div>
        <div className="bg-purple-100 p-4 rounded-lg">
          <h3 className="font-semibold text-purple-800">Couples</h3>
          <p className="text-2xl font-bold text-purple-600">{couples.length}</p>
        </div>
        <div className="bg-orange-100 p-4 rounded-lg">
          <h3 className="font-semibold text-orange-800">Cages</h3>
          <p className="text-2xl font-bold text-orange-600">{cages.length}</p>
        </div>
      </div>

      {/* Formulaire d'ajout */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <h2 className="text-xl font-semibold mb-4">Ajouter un nouveau pigeon</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input
            type="text"
            placeholder="Numéro de bague"
            value={newPigeon.bague}
            onChange={(e) => setNewPigeon({ ...newPigeon, bague: e.target.value })}
            className="px-3 py-2 border rounded-md"
          />
          <select
            value={newPigeon.sex}
            onChange={(e) => setNewPigeon({ ...newPigeon, sex: e.target.value as 'M' | 'F' })}
            className="px-3 py-2 border rounded-md"
          >
            <option value="M">Mâle</option>
            <option value="F">Femelle</option>
          </select>
          <input
            type="text"
            placeholder="Race"
            value={newPigeon.race}
            onChange={(e) => setNewPigeon({ ...newPigeon, race: e.target.value })}
            className="px-3 py-2 border rounded-md"
          />
          <input
            type="date"
            value={newPigeon.birthDate}
            onChange={(e) => setNewPigeon({ ...newPigeon, birthDate: e.target.value })}
            className="px-3 py-2 border rounded-md"
          />
        </div>
        <button
          onClick={handleAddPigeon}
          className="mt-4 bg-blue-500 text-white px-6 py-2 rounded-md hover:bg-blue-600"
        >
          Ajouter le pigeon
        </button>
      </div>

      {/* Liste des pigeons */}
      <div className="bg-white rounded-lg shadow-md">
        <h2 className="text-xl font-semibold p-6 border-b">Liste des pigeons</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bague</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sexe</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Race</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date de naissance</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {pigeons.map((pigeon: Pigeon) => (
                <tr key={pigeon.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{pigeon.bague}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <span className={`px-2 py-1 rounded-full text-xs ${pigeon.sex === 'M' ? 'bg-blue-100 text-blue-800' : 'bg-pink-100 text-pink-800'}`}>
                      {pigeon.sex === 'M' ? 'Mâle' : 'Femelle'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{pigeon.race}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{pigeon.birthDate}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      pigeon.status === 'actif' ? 'bg-green-100 text-green-800' :
                      pigeon.status === 'vendu' ? 'bg-yellow-100 text-yellow-800' :
                      pigeon.status === 'mort' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {pigeon.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => handleDeletePigeon(pigeon.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {pigeons.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              Aucun pigeon trouvé
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
